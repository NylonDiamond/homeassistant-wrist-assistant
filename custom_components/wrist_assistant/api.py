"""Long-poll delta coordinator for Wrist Assistant.

The HTTP wrappers for the watch's traffic now live in `wa_v2_views.py`
under `/api/wrist_assistant/v2/*`. This module owns the coordinator,
session bookkeeping, and the info_summary computation that v2 op
handlers call directly.
"""

from __future__ import annotations

import asyncio
import functools
import hashlib
import logging
import math
import re
import secrets
from collections import deque
from collections.abc import Callable, Collection, Iterable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any

from homeassistant.const import EVENT_STATE_CHANGED
from homeassistant.core import Event, HomeAssistant, State, callback
from homeassistant.helpers.template import Template
from homeassistant.util import dt as dt_util

from . import template_guard
from .logbook_events import log_first_sync

DEFAULT_TIMEOUT_SECONDS = 45
MIN_TIMEOUT_SECONDS = 5
MAX_TIMEOUT_SECONDS = 55
# A watch re-polls right after each reply; a gap longer than this between
# two polls means it is not holding a poll here any more (is_polling).
POLL_GAP_SECONDS = 10
MAX_EVENTS_BUFFER = 5000
MAX_EVENTS_PER_RESPONSE = 250
SESSION_TTL = timedelta(minutes=5)
# How long after its last poll the server knows which whole sets a device holds.
WHOLE_HELD_TTL = timedelta(days=1)
# How long a parked poll waits after a wake before it collects, so a burst
# (a scene setting a dozen lights) goes out as one reply, not a dozen.
WAKE_COALESCE_SECONDS = 0.15
# The least time between two renders of one template for one device, by what
# it reads. A template over a whole domain (``states.sensor``) or every state
# (``states``) is woken by every change there, which in a house of chatty
# sensors is several times a second. Home Assistant's own template tracking
# holds the same two cases back (DOMAIN_STATES_RATE_LIMIT and
# ALL_STATES_RATE_LIMIT in homeassistant.helpers.template). A template that
# reads only named entities has no limit. A change inside the limit is kept
# (``WatchSession.template_dirty``) and rendered once the limit is up, by a
# timed wake of the held poll, so the last value still goes out.
DOMAIN_RENDER_INTERVAL_SECONDS = 1.0
ALL_STATES_RENDER_INTERVAL_SECONDS = 5.0
# A render the guard refused (busy, or over budget) has no dependencies, so
# no change wakes the held poll for it: it is tried again this much later.
REFUSED_RENDER_RETRY_SECONDS = 2.0
# A watch told about a new complication token polls again at once while its
# pull runs, still reporting the old one. That poll is not a lost hint, so a
# lagging report is told again only once the first telling is this old.
TOKEN_REPEAT_AFTER_SECONDS = 20.0
# The watch config kinds the delta reply names, as `watch_config: {kind: rev}`.
# The eight a watch applies (WATCH_CONFIG_PANEL_KINDS in const.py). Never the
# catalog, which only the phone and the panel read.
DELTA_WATCH_CONFIG_KINDS = (
    "pages",
    "behavior",
    "menus",
    "voice",
    "notification_style",
    "status_pages",
    "control_center",
    "rooms",
)

# The state a removed entity's change carries (see _removed_payload): Home
# Assistant's own STATE_UNAVAILABLE, spelled out so the module reads nothing
# more from homeassistant.const than it did.
REMOVED_ENTITY_STATE = "unavailable"

# `watch_config_store.short_hash`: what a reply names beside a revision.
_SHORT_HASH_DIGITS = 16

# A render this long is worth a line in the log.
_SLOW_RENDER_SECONDS = 0.05
# How long a template stopped by a limit is left alone, and how many a session
# keeps. A poll that keeps sending new slow ones meets the caller's budget.
_TEMPLATE_HOLD_BACK_SECONDS = 60.0
_TEMPLATE_HOLD_BACK_MAX = 256

_LOGGER = logging.getLogger(__name__)
_ATTR_DIFF_SENTINEL = object()


def _baselines_of(
    session: WatchSession, entity_ids: Iterable[str]
) -> dict[str, tuple[Any, Any]]:
    """Each entity's attribute and state baseline, ``_ATTR_DIFF_SENTINEL``
    where it has none."""
    return {
        entity_id: (
            session.last_sent_attrs.get(entity_id, _ATTR_DIFF_SENTINEL),
            session.last_sent_state.get(entity_id, _ATTR_DIFF_SENTINEL),
        )
        for entity_id in entity_ids
    }


def _set_baselines(
    session: WatchSession, baselines: dict[str, tuple[Any, Any]]
) -> None:
    """Set the baselines ``_baselines_of`` read, removing a sentinel's."""
    for entity_id, (attrs, state) in baselines.items():
        if attrs is _ATTR_DIFF_SENTINEL:
            session.last_sent_attrs.pop(entity_id, None)
        else:
            session.last_sent_attrs[entity_id] = attrs
        if state is _ATTR_DIFF_SENTINEL:
            session.last_sent_state.pop(entity_id, None)
        else:
            session.last_sent_state[entity_id] = state


def capabilities_hash(capabilities: Iterable[str]) -> str:
    """The ``caps_hash`` a lean poll and its reply carry: the first 16
    lowercase hex digits of SHA-256 over the capabilities, sorted by their
    UTF-8 bytes and joined with ``,``. The watch computes the same over the
    list it holds, so a match means the reply can leave the list out."""
    encoded = sorted(cap.encode() for cap in capabilities)
    return hashlib.sha256(b",".join(encoded)).hexdigest()[:16]


@dataclass(frozen=True, slots=True)
class HeldConfig:
    """The config numbers a polling device says it holds, sent on the poll
    under the same keys a reply carries them (``watch_config``,
    ``http_actions``, ``client_certificate``, and ``addresses``, a hash
    rather than a number). None for a value it did not send, and an older
    app sends none.

    The server records what each reply carried (``_watch_config_sent`` and
    its siblings) when it builds the reply, before the bytes reach the
    device. A reply written into a half-open connection is lost, yet counts
    as delivered. What the device reports on its next poll is the proof: a
    number that differs from the current one means it never learned of the
    change (see ``DeltaCoordinator._held_behind``).
    """

    watch_config: dict[str, int] | None = None
    http_actions: int | None = None
    client_certificate: int | None = None
    addresses: str | None = None
    # The hash of its way (who.py), "" before its first. None from an app that
    # does not know ways, which gets none.
    who: str | None = None

    def watch_config_lags(self, current: dict[str, int]) -> bool:
        """Whether a kind the device reported differs from the current
        revision. A kind it left out is not judged."""
        held = self.watch_config
        if held is None:
            return False
        return any(kind in held and held[kind] != rev for kind, rev in current.items())


# Template tiles' keys (``tile_<hash>``), beside the Show tile ``show_`` keys.
# Their events carry the whole render as ``text`` (capability
# ``template_tile_text``), so the tile draws it and never asks again.
TILE_TEMPLATE_PREFIX = "tile_"
# A longer render goes without ``text``, and its tile asks for itself.
TILE_TEXT_MAX_CHARS = 32 * 1024
# Designer tiles' keys (``design_<hash>``, app repo
# docs/designer_tile_plan_2026-12.md): the compiled template of a tile's
# design, whose render is a JSON object of the design's values. It is rendered
# as text, never parsed into a Python value (``parse_result=False``), and its
# event always carries the render as ``text``, so the device reads the JSON
# exactly as Jinja wrote it (capability ``designer_tiles``). A render over
# ``DESIGN_TEXT_MAX_CHARS`` cannot go whole and is sent as an error. The same
# as ``const.DESIGN_TEMPLATE_PREFIX``; this module imports nothing from const.
DESIGN_TEMPLATE_PREFIX = "design_"
# The longest designer tile render sent, in code points: twice a template
# tile's, since a design's values (list rows, lines of text) are JSON and
# outgrow plain text, and still well under ``template_guard.OUTPUT_CHARS``.
DESIGN_TEXT_MAX_CHARS = 64 * 1024
# The keys whose text a device may say it holds (``template_have``).
_HELD_TEXT_PREFIXES = (TILE_TEMPLATE_PREFIX, DESIGN_TEMPLATE_PREFIX)


def tile_text_hash(text: str) -> str:
    """FNV-1a 64 of the text's UTF-8, in lowercase hex with no padding: the
    digest a device sends in ``template_have`` for the text it holds. The
    app's ``TemplateLiveResults.textHash`` is the same function."""
    value = 0xCBF29CE484222325
    for byte in text.encode("utf-8"):
        value ^= byte
        value = (value * 0x100000001B3) & 0xFFFFFFFFFFFFFFFF
    return format(value, "x")


@dataclass(slots=True)
class _TemplateDeps:
    """Tracked dependencies for a rendered template."""

    entities: frozenset[str]  # specific entity_ids
    domains: frozenset[str]  # domain-level deps (e.g. "light")
    all_states: bool  # True if template uses bare `states`


@dataclass(slots=True)
class WholeHeld:
    """Which entities a device holds with every attribute (``whole_entities``).

    Kept beside the sessions, as a lean device keeps its attributes over a
    session's end (each longer wrist down): the changes it missed are in the
    ring, so the first sets need not go again. ``sent`` are those of replies
    the device has not proven yet, each with the reply's cursor. A poll from
    that cursor on proves it, and one from an older cursor says it was lost."""

    ids: set[str] = field(default_factory=set)
    sent: dict[str, int] = field(default_factory=dict)
    last_seen: datetime = field(default_factory=dt_util.utcnow)

    def clear(self) -> None:
        self.ids.clear()
        self.sent.clear()

    def prove(self, since_cursor: int) -> set[str]:
        """Take a poll's cursor. The entities whose set never arrived."""
        lost = {entity_id for entity_id, cursor in self.sent.items() if since_cursor < cursor}
        self.ids |= self.sent.keys() - lost
        self.sent.clear()
        return lost


@dataclass(slots=True)
class WatchSession:
    """Per-watch subscription data."""

    watch_id: str
    config_hash: str = ""
    entities: set[str] = field(default_factory=set)
    entities_synced: bool = False
    # Of ``entities``, those a live tile shows, sent with all their attributes
    # rather than the slim set, and of these the ones whose whole set the
    # device was not sent yet: the next collect does, changed or not.
    whole: set[str] = field(default_factory=set)
    whole_due: set[str] = field(default_factory=set)
    held: WholeHeld = field(default_factory=WholeHeld)
    templates: dict[str, str] = field(default_factory=dict)
    # The last value sent per template, None for a render that raised.
    template_values: dict[str, str | None] = field(default_factory=dict)
    template_deps: dict[str, _TemplateDeps] = field(default_factory=dict)
    # Template tiles (``tile_`` keys) whose last render was plain text, so
    # their event carries ``text``. A number, a list or a bool is read by
    # the app's own rule, not Python's, and its tile asks for itself. A
    # designer tile's render (``design_`` keys) is never parsed, so it is
    # always plain.
    template_plain: set[str] = field(default_factory=set)
    # Who this session's renders count against (`template_guard.caller_for`).
    template_caller: str | None = None
    # Template sources stopped by a limit, each with the loop time it may run
    # again. By source rather than by tile, since a poll that sends its
    # templates clears the rest of what is kept per tile.
    template_held_back: dict[str, float] = field(default_factory=dict)
    # Counts polls, so a render that finishes after a newer poll came in knows
    # its answer has no reader and leaves the kept values alone.
    poll_serial: int = 0
    # Counts the polls that may wait (a timeout and no force_delta). The
    # newest of them owns the device's replies from the moment it arrives:
    # an older one is a poll the device gave up, whose reply has no reader.
    # Left to run while the newer one renders its first templates, it moved
    # the attribute baselines past a change, and the newer one then diffed
    # that change away. Probes and force_delta polls answer at once beside a
    # held poll and never take its place.
    poll_claim: int = 0
    # The loop time of each template's last render, for the rate limit of a
    # template over a domain or every state (`DOMAIN_RENDER_INTERVAL_SECONDS`).
    template_last_render: dict[str, float] = field(default_factory=dict)
    # Templates a change was due for but held back by that limit: rendered by
    # the next collect once the limit is up, whatever the cursor says.
    template_dirty: set[str] = field(default_factory=set)
    # The one timed wake of this device's held poll for the earliest of them.
    template_wake: asyncio.TimerHandle | None = None
    # A render changed what some template reads, so the wake index
    # (`DeltaCoordinator._rebuild_watcher_index`) is out of date.
    template_deps_moved: bool = False
    last_seen: datetime = field(default_factory=dt_util.utcnow)
    first_seen: datetime = field(default_factory=dt_util.utcnow)
    last_poll_interval: timedelta | None = None
    last_sent_attrs: dict[str, dict[str, Any]] = field(default_factory=dict)
    # The state word last sent per entity, beside last_sent_attrs and reset
    # with it. A change whose state matches it and whose attribute diff is
    # empty tells this watch nothing and is left out of its reply.
    last_sent_state: dict[str, str] = field(default_factory=dict)
    # The cursor of the last reply written while diffs were on, so the
    # baselines above match a device holding exactly that reply. A poll from
    # an older cursor never got it (a lost or cancelled reply), and its
    # baselines are dropped.
    diff_cursor: int | None = None

    def keep_baselines(self, entity_ids: set[str]) -> None:
        """Forget the attribute and state baselines of every entity not in
        ``entity_ids``, keeping the rest."""
        for baseline in (self.last_sent_attrs, self.last_sent_state):
            for entity_id in [e for e in baseline if e not in entity_ids]:
                del baseline[entity_id]

    def ask_whole(self, entity_ids: set[str], again: bool) -> None:
        """Take a poll's ``whole_entities``, which came beside its entities.
        Each one the device does not hold whole yet is due, and all of them
        when ``again`` (the device starts over with what it holds)."""
        if again:
            self.held.clear()
        self.held.ids &= entity_ids
        self.whole = entity_ids
        self.owe_whole(entity_ids - self.held.ids)

    def owe_whole(self, entity_ids: set[str]) -> None:
        """The device lacks the whole set of these."""
        for entity_id in entity_ids - self.whole_due:
            self.last_sent_attrs.pop(entity_id, None)
            self.last_sent_state.pop(entity_id, None)
        self.whole_due = (self.whole_due | entity_ids) & self.whole

    def clear_baselines(self) -> None:
        self.last_sent_attrs.clear()
        self.last_sent_state.clear()
        self.diff_cursor = None

    def clear_template_values(self) -> None:
        self.template_values.clear()
        self.template_deps.clear()
        self.template_plain.clear()
        self.template_last_render.clear()
        self.template_dirty.clear()
        self.template_deps_moved = True

    def replace_templates(
        self, templates: dict[str, str], have: dict[str, str] | None
    ) -> None:
        """Take a poll's template list. Every value goes, as a reply marks
        its values sent when it is built and a stopped poll may have lost one,
        except a template tile's or a designer tile's the device says it
        holds: ``have`` names, by key, the hash (`tile_text_hash`) of the text
        it last got. A key in
        the new list whose kept text has that hash keeps its value and
        dependencies, so a page change does not render it again. A key the
        rate limit held a change back for (``template_dirty``) is not kept:
        the device holds the old text, and the cursor of this poll is past
        the change, so only a render now brings it the new one."""
        kept: dict[str, tuple[str, _TemplateDeps]] = {}
        for key, digest in (have or {}).items():
            value = self.template_values.get(key)
            deps = self.template_deps.get(key)
            if (
                key.startswith(_HELD_TEXT_PREFIXES)
                and key in templates
                and self.templates.get(key) == templates[key]
                and key in self.template_plain
                and value is not None
                and deps is not None
                and tile_text_hash(value) == digest
                and key not in self.template_dirty
            ):
                kept[key] = (value, deps)
        self.templates = templates
        self.clear_template_values()
        for key, (value, deps) in kept.items():
            self.template_values[key] = value
            self.template_deps[key] = deps
            self.template_plain.add(key)


@dataclass(slots=True)
class DeltaEvent:
    """Single state change in the ring buffer.

    Holds HA's own State, which is immutable, and leaves the watch payload
    to be built the first time a poll asks for it (see _event_payload).
    Most buffered changes belong to entities no watch follows, and a
    payload walks every attribute, so building it on arrival cost a deep
    copy per state change in the house.
    """

    cursor: int
    entity_id: str
    state: State
    payload: dict[str, Any] | None = None
    # The same with the attributes of an entity asked for whole
    # (``whole_entities``), built when the first such session asks.
    whole: dict[str, Any] | None = None
    # The entity left the state machine (deleted, or renamed to another id).
    # ``state`` is then its last state, and the payload says ``unavailable``
    # with ``removed: true`` (see _event_payload). ``removed_at`` is when.
    removed: bool = False
    removed_at: float | None = None


# An entity a poll asks for whole (``whole_entities``) keeps every attribute, for
# a live tile, but one bigger than this as JSON, one a reply cannot hold, and
# one that holds a secret.
WHOLE_ATTRIBUTE_MAX_BYTES = 32 * 1024
_SECRET_ATTRIBUTE_RE = re.compile(
    r"access_?token|refresh_?token|auth_?token|password|passphrase|passcode|secret|api_?key|private_?key",
    re.IGNORECASE,
)


def _json_size(value: Any, left: int) -> int:
    """About how many bytes the value, made of plain JSON types, takes as
    JSON. ValueError once that is over ``left``, or for a value the reply's
    encoder refuses: a number past 64 bits or a broken character."""
    if isinstance(value, str):
        size = len(value.encode("utf-8")) + 2
    elif isinstance(value, bool) or value is None:
        size = 5
    elif isinstance(value, int):
        if not -(2**63) <= value < 2**64:
            raise ValueError("number too big")
        size = len(str(value))
    elif isinstance(value, float):
        size = len(repr(value))
    elif isinstance(value, dict):
        size = 2
        for key, item in value.items():
            size += _json_size(key, left - size) + 2
            size += _json_size(item, left - size)
    else:
        size = 2
        for item in value:
            size += _json_size(item, left - size) + 1
    if size > left:
        raise ValueError("too big")
    return size


def _whole_attributes(domain: str, attrs: dict[str, Any]) -> dict[str, Any]:
    """The attributes, already plain JSON types, of an entity asked for whole:
    everything the slim list has, and the rest that may go."""
    slim = _SLIM_ATTRIBUTES.get(domain, frozenset())
    kept: dict[str, Any] = {}
    for key, value in attrs.items():
        if key not in slim:
            if _SECRET_ATTRIBUTE_RE.search(key):
                continue
            try:
                _json_size(value, WHOLE_ATTRIBUTE_MAX_BYTES)
            except ValueError:
                continue
        kept[key] = value
    return kept


_SLIM_ATTRIBUTES: dict[str, set[str]] = {
    "light": {
        "friendly_name", "brightness", "color_temp", "color_temp_kelvin",
        "rgb_color", "hs_color", "xy_color", "color_mode", "supported_color_modes",
        "min_mireds", "max_mireds", "min_color_temp_kelvin", "max_color_temp_kelvin",
        "effect", "effect_list", "supported_features", "rgbw_color",
        "icon", "entity_picture",
        # A light group's members, for the app's Lights tab.
        "entity_id",
    },
    "switch": {
        "friendly_name", "device_class", "icon", "entity_picture",
    },
    "cover": {
        "friendly_name", "device_class", "current_position", "current_tilt_position",
        # Which tilts are open and closed (Home Assistant 2026.12), for the
        # watch's Tilt page.
        "open_tilt_position", "closed_tilt_positions",
        "supported_features", "icon", "entity_picture",
    },
    "valve": {
        "friendly_name", "device_class", "current_position", "current_tilt_position",
        "supported_features", "icon", "entity_picture",
    },
    "climate": {
        "friendly_name", "hvac_modes", "hvac_action", "current_temperature",
        "temperature", "target_temp_high", "target_temp_low", "fan_mode", "fan_modes",
        "preset_mode", "preset_modes", "humidity", "target_humidity",
        "current_humidity", "min_humidity", "max_humidity", "target_temp_step",
        "swing_mode", "swing_modes", "aux_heat",
        "supported_features",
        "min_temp", "max_temp", "icon", "entity_picture",
    },
    "fan": {
        "friendly_name", "percentage", "preset_mode", "preset_modes",
        "oscillating", "direction", "percentage_step", "supported_features",
        "icon", "entity_picture",
    },
    "lock": {
        "friendly_name", "code_format", "icon", "entity_picture",
    },
    "media_player": {
        "friendly_name", "media_title", "media_artist", "media_album_name",
        "media_content_type", "media_content_id", "media_duration", "media_position",
        "media_position_updated_at", "app_name", "group_members",
        "volume_level", "is_volume_muted", "source", "source_list",
        "sound_mode", "sound_mode_list", "shuffle", "repeat",
        "supported_features", "entity_picture",
        "icon", "device_class",
        "mass_player_type",
        "mass_player_id", "active_queue", "queue_index", "items_in_queue",
        "stream_title",
    },
    "camera": {
        "friendly_name", "entity_picture", "frontend_stream_type", "icon",
    },
    "binary_sensor": {
        "friendly_name", "device_class", "icon", "entity_picture",
    },
    "sensor": {
        "friendly_name", "device_class", "unit_of_measurement", "state_class",
        "supported_features", "icon", "entity_picture",
    },
    "person": {
        "friendly_name", "entity_picture", "gps_accuracy", "latitude", "longitude",
        "source", "source_type", "location_accuracy", "location_name",
        "icon",
    },
    "alarm_control_panel": {
        "friendly_name", "code_arm_required", "code_format", "changed_by",
        "supported_features", "icon",
        "entity_picture",
    },
    "vacuum": {
        "friendly_name", "battery_level", "fan_speed", "fan_speed_list",
        "rooms", "room_list", "cleaning_modes", "cleaning_mode_list",
        "supported_features", "status", "icon", "entity_picture",
    },
    "input_boolean": {
        "friendly_name", "icon", "entity_picture",
    },
    "input_number": {
        "friendly_name", "min", "max", "step", "mode",
        "unit_of_measurement", "icon", "entity_picture",
    },
    "number": {
        "friendly_name", "min", "max", "step", "mode",
        "unit_of_measurement", "icon", "entity_picture",
    },
    "input_select": {
        "friendly_name", "options", "icon", "entity_picture",
    },
    "select": {
        "friendly_name", "options", "icon", "entity_picture",
    },
    "scene": {
        "friendly_name", "icon", "entity_picture",
    },
    "script": {
        "friendly_name", "icon", "entity_picture",
    },
    "automation": {
        "friendly_name", "last_triggered", "mode", "icon", "entity_picture",
    },
    "timer": {
        "friendly_name", "duration", "remaining", "finishes_at", "icon",
    },
    "remote": {
        "friendly_name", "activity_list", "current_activity", "icon",
        "entity_picture",
    },
    "button": {
        "friendly_name", "device_class", "icon", "entity_picture",
    },
    "input_button": {
        "friendly_name", "icon", "entity_picture",
    },
    "update": {
        "friendly_name", "installed_version", "latest_version", "skipped_version",
        "in_progress", "update_percentage", "release_summary", "release_url",
        "title", "supported_features", "icon", "entity_picture",
    },
    "device_tracker": {
        "friendly_name", "source_type", "latitude", "longitude",
        "gps_accuracy", "location_accuracy", "location_name",
        "icon", "entity_picture",
    },
    "water_heater": {
        "friendly_name", "current_operation", "operation_list",
        "temperature", "current_temperature", "min_temp", "max_temp",
        "target_temp_step", "is_away_mode_on", "away_mode", "supported_features",
        "icon", "entity_picture",
    },
    "humidifier": {
        "friendly_name", "target_humidity", "humidity", "current_humidity",
        "min_humidity", "max_humidity", "target_humidity_step",
        "available_modes", "mode", "action", "supported_features",
        "icon", "entity_picture",
    },
    "calendar": {
        "friendly_name", "message", "description", "location",
        "start_time", "end_time", "all_day",
        "icon", "entity_picture",
    },
    "image": {
        "friendly_name", "entity_picture", "icon",
    },
    "weather": {
        "friendly_name", "temperature", "apparent_temperature", "dew_point",
        "humidity", "pressure", "wind_speed", "wind_bearing", "wind_gust_speed",
        "visibility", "cloud_coverage", "uv_index",
        "temperature_unit", "pressure_unit", "wind_speed_unit",
        "visibility_unit", "precipitation_unit",
        "forecast", "icon", "entity_picture",
    },
    "zone": {
        "friendly_name", "latitude", "longitude", "radius",
        "passive", "persons", "icon", "entity_picture",
    },
    "lawn_mower": {
        "friendly_name", "icon", "entity_picture",
    },
    "siren": {
        "friendly_name", "supported_features", "available_tones",
        "icon", "entity_picture",
    },
    "event": {
        "friendly_name", "icon", "entity_picture",
    },
    "todo": {
        "friendly_name", "icon", "entity_picture",
    },
    "input_text": {
        "friendly_name", "icon", "entity_picture",
    },
    "input_datetime": {
        "friendly_name", "has_date", "has_time",
        "icon", "entity_picture",
    },
    "date": {
        "friendly_name", "icon", "entity_picture",
    },
    "time": {
        "friendly_name", "icon", "entity_picture",
    },
    "datetime": {
        "friendly_name", "icon", "entity_picture",
    },
    "assist_satellite": {
        "friendly_name", "assist_pipeline", "pipeline",
        "vad_sensitivity", "use_wake_word",
        "wake_word_engine", "wake_word_id",
        "icon", "entity_picture",
    },
}


class DeltaCoordinator:
    """Tracks state changes and serves filtered long-poll responses."""

    def __init__(self, hass: HomeAssistant) -> None:
        # Set by async_shutdown: a poll that reaches its park after that ends
        # at once, since no state change will ever wake it.
        self._closed = False
        self.hass = hass
        self._sessions: dict[str, WatchSession] = {}
        self._events: deque[DeltaEvent] = deque(maxlen=MAX_EVENTS_BUFFER)
        self._cursor = 0
        self._generation = 0
        # Names this coordinator's cursors. A new one on every start and every
        # reload, so a lean poll holding a cursor from an earlier one is told
        # to resync even when the number happens to be in range.
        self._epoch = secrets.token_hex(8)
        self._waiters: dict[str, asyncio.Event] = {}  # watch_id → per-waiter event
        self._entity_to_watchers: dict[str, set[str]] = {}  # entity_id → {watch_ids}
        self._domain_watchers: set[str] = set()  # watch_ids with domain-level template deps
        self._wake_all_watchers: set[str] = set()  # watch_ids with all_states template deps
        self._event_times: deque[float] = deque(maxlen=MAX_EVENTS_BUFFER)
        self._session_callbacks: list[callback] = []
        self._poll_callbacks: list[Callable[[str], None]] = []
        # `designer_tiles` (const.DESIGNER_TILES_CAPABILITY) is here, beside
        # `template_tile_text`, since what it promises is this coordinator's
        # own: `design_` keys rendered as text (DESIGN_TEMPLATE_PREFIX), and
        # the view's longer cap for them. `poll_takes_over`: the newest poll
        # that may wait owns the device's replies from its arrival
        # (`WatchSession.poll_claim`), so the app keeps attribute diffs on
        # after a poll it dropped.
        self._capabilities: set[str] = {"smart_camera_stream", "template_subscriptions", "compact_events", "attribute_diffs", "instant_poll", "template_tile_text", "designer_tiles", "poll_takes_over"}
        self._sorted_capabilities: list[str] = sorted(self._capabilities)
        self._caps_hash = capabilities_hash(self._capabilities)
        # Devices whose first sync since this server started is logged, so a
        # watch coming back after the session TTL is not logged again.
        self._first_sync_logged: set[str] = set()
        # What each device holds of the entities it asked for whole.
        self._whole_held: dict[str, WholeHeld] = {}
        # Custom complications ride the poll: the owner's store token goes
        # out on every reply, the watch's applied token comes in on every
        # request, and a commit wakes the parked poll. None until setup
        # attaches the store (attach_complication_store).
        self._complication_store: Any | None = None
        # watch_id → loop time of its last poll, for is_polling().
        self._last_poll_at: dict[str, float] = {}
        # watch_id → store token the watch was last handed on a reply while
        # its applied token differed. Bounds the "you are behind" reply to
        # once per token change, so a watch whose pull keeps failing waits
        # out the poll window instead of spinning on immediate empty replies.
        self._token_notified: dict[str, int] = {}
        # watch_id → the token it was told once more because its applied
        # token still lagged one it had been told (the first reply may have
        # been lost in a half-open connection). Once per token, like
        # _held_repeated for the config numbers.
        self._token_repeated: dict[str, int] = {}
        # watch_id → loop time of the first telling of _token_notified.
        self._token_notified_at: dict[str, float] = {}
        # Devices paired (or paired again) since their last telling of the
        # token (see note_paired). In memory only, like the marks above.
        self._just_paired: set[str] = set()
        # Watch config rides the poll the same way: every reply with a body
        # names the signer's revision of every kind a watch applies
        # (DELTA_WATCH_CONFIG_KINDS), and a save wakes the parked poll (see
        # watch_config_changed). None until setup attaches the store
        # (attach_watch_config_store).
        self._watch_config_store: Any | None = None
        # watch_id → the watch_config revisions its last reply with a body
        # carried. A poll whose revisions moved since then is answered at once
        # with an empty reply, once per change, like _token_notified. A poll
        # that parks or probes with nothing recorded (its first after a prune,
        # or after a bodiless 204) records the current revisions first, so a
        # save that wakes it has something to compare against.
        self._watch_config_sent: dict[str, dict[str, int]] = {}
        # Each watch's stored voice list, asked about on every poll that
        # carries `voices_hash` (see handle_poll). None until setup attaches
        # it (attach_watch_voices_store).
        self._watch_voices_store: Any | None = None
        # The home's HTTP action library rides the poll too: every reply with
        # a body names its revision as `http_actions`, and a save or a
        # hand-over wakes every parked poll (see http_actions_changed). None
        # until setup attaches the store (attach_http_actions_store).
        self._http_actions_store: Any | None = None
        # watch_id → the library revision its last reply with a body carried,
        # kept like _watch_config_sent so a woken poll can tell news.
        self._http_actions_sent: dict[str, int] = {}
        # The home map's rev rides every reply with a body as `home_map_rev`
        # while a map is stored (see home_map_revision), and any save wakes
        # every parked poll (see home_map_changed), wherever it was made:
        # the iPhone, the panel. None until setup attaches the store
        # (attach_home_map_store).
        self._home_map_store: Any | None = None
        # watch_id → the map rev its last reply with a body carried (0 noted
        # before it parks while no map is stored), kept like
        # _http_actions_sent so a woken poll can tell news.
        self._home_map_sent: dict[str, int] = {}
        # The running timers (timed_actions.py) ride every reply with a body
        # as `timers`, and any change wakes every parked poll (see
        # timed_actions_changed). None until setup attaches them.
        self._timed_actions: Any | None = None
        # watch_id → the timers rev its last reply with a body carried, kept
        # like _home_map_sent so a woken poll can tell news.
        self._timers_sent: dict[str, int] = {}
        # The lights' saved looks (light_favorites.py) ride every reply with
        # a body as `light_favorites`, kept and woken as the timers are.
        self._light_favorites: Any | None = None
        self._favorites_sent: dict[str, int] = {}
        # The family book (family_book.py): only its number rides, as
        # `family_book`, on every reply with a body, kept and woken as the
        # timers are.
        self._family_book: Any | None = None
        self._family_book_sent: dict[str, int] = {}
        # What the home shows on an iPad (pad_show.py) rides the replies to that
        # iPad as `pad_show` until it answers. None until setup attaches it.
        self._pad_show: Any | None = None
        # Live watts (live_watts.py): what each linked plug, light or fan
        # draws rides every reply with a body as `watts`, and a power
        # sensor's change wakes only the devices subscribed to its switch,
        # by the wake rule there. None until setup attaches it.
        self._live_watts: Any | None = None
        # Tell me when (tell_me_when.py): the tiles with an alert of the
        # device's user ride every reply with a body as `alerts`, and a change
        # wakes only that user's parked polls (see tell_me_changed). None
        # until setup attaches it.
        self._tell_me_when: Any | None = None
        # watch_id → the alerts rev of its user that its last reply with a
        # body carried, kept like _timers_sent.
        self._alerts_sent: dict[str, int] = {}
        # The bound user's client certificate rides the poll the same way:
        # every reply with a body names that user's revision as
        # `client_certificate` once the user has a record, and a change wakes
        # the parked polls of that user's devices (see
        # client_certificate_changed). None until setup attaches the store and
        # the question that names a device's user
        # (attach_client_certificate_store).
        self._client_certificate_store: Any | None = None
        self._user_of: Callable[[str], str | None] | None = None
        # watch_id → the certificate revision its last reply with a body
        # carried, kept like _http_actions_sent.
        self._client_certificate_sent: dict[str, int] = {}
        # Each device's two addresses ride the poll as a hash (`addresses`,
        # see watch_addresses.py), a watch's and an iPhone's alike:
        # ``_addresses_of(watch_id)`` gives it, None for an unknown id. It
        # moves when the panel or the device sets an address, which wakes
        # that device's poll, and when Home
        # Assistant's own Network settings change what an automatic address
        # resolves to, which the next poll finds. None until setup attaches
        # it (attach_addresses).
        self._addresses_of: Callable[[str], str | None] | None = None
        # watch_id → the addresses hash its last reply with a body carried,
        # kept like _http_actions_sent.
        self._addresses_sent: dict[str, str] = {}
        # Who uses the device (who.py), on the poll as `who`. None until setup
        # attaches it (attach_who).
        self._who_of: Callable[[str], dict[str, Any] | None] | None = None
        # Whether a watch's iPhone may still move its setup here rides the
        # poll as `may_await_move`: ``_move_wait_of(watch_id)`` gives it, None
        # for an iPhone or an unknown id. None until setup attaches it
        # (attach_move_wait).
        self._move_wait_of: Callable[[str], bool | None] | None = None
        # What the store holds of a device's own report rides the poll as
        # `stored_metadata`, so the device can report again when the store fell
        # behind. None until setup attaches it (attach_stored_metadata).
        self._stored_metadata_of: Callable[[str], dict[str, Any] | None] | None = None
        # watch_id → the value its last reply with a body carried, kept like
        # _http_actions_sent. A change earns a poll one empty reply.
        self._move_wait_sent: dict[str, bool] = {}
        # watch_id → for each of "watch_config", "http_actions",
        # "client_certificate" and "addresses", the value a reply carried to
        # a poll whose own report (HeldConfig) was behind it. A report still
        # behind that value earns no second immediate reply: once per change,
        # as for the complication token, so a device whose pull keeps failing
        # parks.
        self._held_repeated: dict[str, dict[str, Any]] = {}
        # Answers whether a device id still has a secret here. None until
        # setup attaches it (attach_device_check), and then a poll for an id
        # it says no to gets a bodiless 204 and opens no session.
        self._device_known: Callable[[str], bool] | None = None
        self._phone_voice_read: Callable[[str], Any] | None = None
        self._phone_voice_readers: Callable[[str], Iterable[str]] | None = None
        self._unsub_state_changed = hass.bus.async_listen(
            EVENT_STATE_CHANGED, self._handle_state_changed
        )

    def register_capability(self, cap: str) -> None:
        """Register a server capability advertised to clients."""
        self._capabilities.add(cap)
        self._sorted_capabilities = sorted(self._capabilities)
        self._caps_hash = capabilities_hash(self._capabilities)

    @property
    def epoch(self) -> str:
        """This coordinator's epoch (see ``_epoch``)."""
        return self._epoch

    @property
    def capabilities(self) -> list[str]:
        """Every registered capability, sorted.

        The same list the delta reply carries. The unauthenticated version
        probe serves it too, because an app has to know what this server can
        do before it has a signed identity to ask with.
        """
        return list(self._sorted_capabilities)

    # ── custom complications on the poll ──────────────────────────────

    @callback
    def attach_complication_store(self, store: Any) -> None:
        """Wire the complication store in: token on replies, ack on requests,
        and a commit wakes the owner's parked poll."""
        self._complication_store = store
        store.async_set_wake_callback(self.wake_watch)

    @callback
    def wake_watch(self, watch_id: str, *, renotify: bool = False) -> None:
        """Release this watch's parked long-poll, if it has one.

        ``renotify`` forgets that the watch was already told about the
        current token, so the panel's "Send to watch" can hand it out again
        to a watch that missed the first wake.
        """
        if renotify:
            self._token_notified.pop(watch_id, None)
            self._token_repeated.pop(watch_id, None)
            self._token_notified_at.pop(watch_id, None)
        waiter = self._waiters.get(watch_id)
        if waiter is not None:
            waiter.set()

    def is_polling(self, watch_id: str) -> bool:
        """Whether this watch holds a long-poll here right now (or did within
        the gap between two consecutive polls)."""
        if watch_id in self._waiters:
            return True
        last = self._last_poll_at.get(watch_id)
        return last is not None and self.hass.loop.time() - last < POLL_GAP_SECONDS

    def seconds_since_poll(self, watch_id: str) -> float | None:
        """How long since this watch last polled, or None when it has not
        polled since this server started.

        Read from `_last_poll_at`, which is pruned alongside the watch's
        session once both are five minutes stale, and in memory only. So the
        answer is None after a restart, and None again once a watch has been
        away long enough for the number to matter. The panel's chip reads the
        watch's Last activity sensor when this returns None, which is a
        RestoreSensor holding the same moment across both gaps.
        """
        last = self._last_poll_at.get(watch_id)
        if last is None:
            return None
        return max(0.0, self.hass.loop.time() - last)

    def complications_token(self, watch_id: str) -> int | None:
        """The owner's store token, or None when no store is attached."""
        if self._complication_store is None:
            return None
        return self._complication_store.owner_token(watch_id)

    def _complications_behind(self, watch_id: str, applied: int | None) -> bool:
        """True when the watch should be handed the current token now: it
        told us what it applied, that is older, and it has not been told
        about this token yet, or was told only once, at least
        TOKEN_REPEAT_AFTER_SECONDS ago, and still lags it."""
        if applied is None:
            return False
        server = self.complications_token(watch_id)
        if server is None or server == applied:
            return False
        if self._token_notified.get(watch_id) != server:
            return True
        if self._token_repeated.get(watch_id) == server:
            return False
        told_at = self._token_notified_at.get(watch_id)
        return (
            told_at is None
            or self.hass.loop.time() - told_at >= TOKEN_REPEAT_AFTER_SECONDS
        )

    def _note_complications_notified(
        self, watch_id: str, token: int, applied: int | None
    ) -> None:
        """After a reply carries ``token`` to a poll that applied
        ``applied``: a watch that differs has now been told. One told before
        and still lagging has now been told once more.

        The first telling after a (re)pair (see ``note_paired``) is recorded
        without its time, so a report still lagging on the next poll is told
        once more at once rather than after TOKEN_REPEAT_AFTER_SECONDS. A
        watch that has just paired starts its long poll several times over
        and learns the capability list from that same first reply, so it can
        drop the first telling; waiting out the window then parked its next
        poll for a whole long poll before its complications came."""
        if applied is None or token == applied:
            return
        if self._token_notified.get(watch_id) == token:
            self._token_repeated[watch_id] = token
        elif watch_id in self._just_paired:
            self._token_notified_at.pop(watch_id, None)
        else:
            self._token_notified_at[watch_id] = self.hass.loop.time()
        self._just_paired.discard(watch_id)
        self._token_notified[watch_id] = token

    @callback
    def note_paired(self, watch_id: str) -> None:
        """A device was just paired, or paired again under the same id (a
        replace-pairing after the watch app was reinstalled, say).

        Whatever the earlier pairing was told belongs to an app that may no
        longer exist: its complication token marks, the config numbers its
        replies carried, and the once-per-value marks on its reports are
        dropped, so the new app's first lagging report is answered at once.
        Its first telling of the token also does not hold back a repeat (see
        ``_note_complications_notified``). The session stays: its entity list
        is the watch's, and a removed device goes through ``drop_session``.
        """
        self._token_notified.pop(watch_id, None)
        self._token_repeated.pop(watch_id, None)
        self._token_notified_at.pop(watch_id, None)
        self._watch_config_sent.pop(watch_id, None)
        self._http_actions_sent.pop(watch_id, None)
        self._home_map_sent.pop(watch_id, None)
        self._timers_sent.pop(watch_id, None)
        self._favorites_sent.pop(watch_id, None)
        self._family_book_sent.pop(watch_id, None)
        self._alerts_sent.pop(watch_id, None)
        if self._live_watts is not None:
            self._live_watts.forget(watch_id)
        self._client_certificate_sent.pop(watch_id, None)
        self._addresses_sent.pop(watch_id, None)
        self._move_wait_sent.pop(watch_id, None)
        self._held_repeated.pop(watch_id, None)
        self._just_paired.add(watch_id)

    # ── watch config on the poll ──────────────────────────────────────

    @callback
    def attach_watch_config_store(self, store: Any) -> None:
        """Wire the watch config store in for reading: the signer's revisions
        go out on every reply. The wake on a save is wired by setup, which
        adds watch_config_changed as a store listener."""
        self._watch_config_store = store

    @callback
    def attach_phone_voice(
        self,
        read: Callable[[str], Any],
        readers: Callable[[str], Iterable[str]],
    ) -> None:
        """Wire in an iPhone's read of its user's watches' voice.

        ``read`` answers the record a device id reads, None for a watch or for
        a phone with nothing to read. ``readers`` answers the phones that read
        a watch's voice. Setup holds the secret store these need.
        """
        self._phone_voice_read = read
        self._phone_voice_readers = readers

    def _phone_voice_record(self, watch_id: str) -> Any:
        read = self._phone_voice_read
        if read is None:
            return None
        try:
            return read(watch_id)
        except Exception:  # noqa: BLE001 (a read must not fail the poll)
            _LOGGER.debug("No voice to read for %s", watch_id, exc_info=True)
            return None

    def watch_config_revisions(self, watch_id: str) -> dict[str, int] | None:
        """The signer's own revision of every kind in DELTA_WATCH_CONFIG_KINDS,
        0 for a kind it holds no record of. None when no store is attached or
        this owner's file could not be read: the reply then leaves the field
        out rather than saying "no record", which would be wrong.

        One kind is not an iPhone's own: its ``voice`` is the record it reads
        from its user's watches (``attach_phone_voice``), 0 with none."""
        store = self._watch_config_store
        if store is None:
            return None
        try:
            held = store.revisions(watch_id)
        except Exception:  # noqa: BLE001 (an unreadable file must not fail the poll)
            _LOGGER.debug("No watch config revisions for %s", watch_id, exc_info=True)
            return None
        revisions = {kind: int(held.get(kind, 0)) for kind in DELTA_WATCH_CONFIG_KINDS}
        voice = self._phone_voice_record(watch_id)
        if voice is not None:
            revisions["voice"] = int(voice.revision)
        return revisions

    def watch_config_hashes(self, watch_id: str) -> dict[str, str] | None:
        """The signer's short hash (``watch_config_store.short_hash``, the
        first 16 hex digits of the record's SHA-256) of every kind in
        DELTA_WATCH_CONFIG_KINDS that has a record with a hash. None when
        ``watch_config_revisions`` is None. An iPhone's ``voice`` is the record
        it reads, as there."""
        store = self._watch_config_store
        if store is None:
            return None
        try:
            held = store.short_hashes(watch_id)
        except Exception:  # noqa: BLE001 (an unreadable file must not fail the poll)
            _LOGGER.debug("No watch config hashes for %s", watch_id, exc_info=True)
            return None
        hashes = {kind: held[kind] for kind in DELTA_WATCH_CONFIG_KINDS if kind in held}
        voice = self._phone_voice_record(watch_id)
        if voice is not None and voice.hash:
            hashes["voice"] = voice.hash[:_SHORT_HASH_DIGITS]
        return hashes

    def _watch_config_behind(
        self, watch_id: str, held: HeldConfig | None = None
    ) -> bool:
        """True when the revisions moved since the last reply this watch was
        handed with a body (or recorded before it parked or probed, see
        _note_watch_config_baseline), or when the watch's own report says it
        never got them (see _held_behind). A watch with nothing recorded and
        nothing reported is not behind: its next reply with a body carries
        the field anyway."""
        current = self.watch_config_revisions(watch_id)
        if current is None:
            return False
        sent = self._watch_config_sent.get(watch_id)
        if sent is not None and current != sent:
            return True
        return held is not None and self._held_behind(
            watch_id, "watch_config", held.watch_config_lags(current), current
        )

    def _held_behind(
        self, watch_id: str, channel: str, lags: bool, current: Any
    ) -> bool:
        """True when the device's own report on this poll lags the current
        value of ``channel`` and no reply has yet answered such a report
        with that value.

        The ``_sent`` records say what a reply carried, not what arrived: a
        reply woken into a half-open connection is lost while counting as
        delivered, and without this the replacement poll would park. The
        report settles it. The once-per-value rule keeps a device whose pull
        keeps failing (and so keeps reporting the old number) from turning
        every poll into an immediate reply."""
        if not lags:
            return False
        return self._held_repeated.get(watch_id, {}).get(channel) != current

    def _note_held(
        self, watch_id: str, channel: str, lags: bool, carried: Any
    ) -> None:
        """After a reply carries ``carried`` for ``channel``: remember it
        when the poll's report lagged it (see _held_behind), and forget any
        earlier one when it did not. A mark only ever holds back a report
        lagging that same value, so one left over after the value moves on
        does no harm; it goes with the session."""
        if lags:
            self._held_repeated.setdefault(watch_id, {})[channel] = carried
            return
        repeated = self._held_repeated.get(watch_id)
        if repeated is not None:
            repeated.pop(channel, None)
            if not repeated:
                del self._held_repeated[watch_id]

    def _note_watch_config_baseline(self, watch_id: str) -> None:
        """Record the current revisions for a watch that has none recorded.

        Called before a poll parks or a probe answers. Without it, a watch
        whose record was pruned, or whose last answer was a bodiless 204,
        would not count as behind when a save wakes it: the poll would park
        again and the save would wait for the next reply with a body. An
        unreadable owner file records nothing, as it puts nothing on a reply.
        """
        if watch_id in self._watch_config_sent:
            return
        current = self.watch_config_revisions(watch_id)
        if current is not None:
            self._watch_config_sent[watch_id] = current

    @callback
    def watch_config_changed(self, change: Any) -> None:
        """Store listener: a save of any kind in DELTA_WATCH_CONFIG_KINDS wakes
        that owner's parked poll, which answers at once with the new revision.

        Any saver counts (a panel save, a restore, a device's own put, a
        forget or move). ``renotify`` stays False: it only re-arms the
        complication token, which this change did not touch. An owner with no
        parked poll is a no-op, as for every wake.

        A save of a watch's ``voice`` also wakes the phones that read it, so a
        panel save reaches an open iPhone at once.
        """
        if change.kind not in DELTA_WATCH_CONFIG_KINDS:
            return
        self.wake_watch(change.owner_watch_id, renotify=False)
        if change.kind == "voice" and self._phone_voice_readers is not None:
            try:
                phones = list(self._phone_voice_readers(change.owner_watch_id))
            except Exception:  # noqa: BLE001 (a wake must not fail a save)
                _LOGGER.debug("No phones to wake for %s", change.owner_watch_id, exc_info=True)
                return
            for phone_id in phones:
                self.wake_watch(phone_id, renotify=False)

    # ── the home's HTTP action library on the poll ────────────────────

    @callback
    def attach_http_actions_store(self, store: Any) -> None:
        """Wire the HTTP action library in for reading: its revision goes out
        on every reply. The wake on a change is wired by setup, which adds
        http_actions_changed as a store listener."""
        self._http_actions_store = store

    def http_actions_revision(self) -> int | None:
        """The library's revision, 0 for none yet. None when no store is
        attached or its file could not be read: the reply then leaves the
        field out."""
        store = self._http_actions_store
        if store is None or not store.available:
            return None
        return int(store.revision)

    def http_actions_hash(self) -> str | None:
        """The library's public list short hash
        (``HTTPActionsStore.short_hash``, 16 lowercase hex digits), for the
        reply's ``http_actions_hash``. None at revision 0, with no store, or
        for a file that could not be read: the reply then leaves the field
        out and a device goes by the revision alone."""
        store = self._http_actions_store
        if store is None or not store.available:
            return None
        try:
            return store.short_hash()
        except Exception:  # noqa: BLE001 (a hash must not fail the poll)
            _LOGGER.debug("No HTTP action library hash", exc_info=True)
            return None

    def _http_actions_behind(
        self, watch_id: str, held: HeldConfig | None = None
    ) -> bool:
        """True when the library moved since the last reply this watch was
        handed with a body (or the baseline noted before it parked), or the
        watch's own report lags it (see _held_behind)."""
        current = self.http_actions_revision()
        if current is None:
            return False
        sent = self._http_actions_sent.get(watch_id)
        if sent is not None and current != sent:
            return True
        return held is not None and self._held_behind(
            watch_id,
            "http_actions",
            held.http_actions is not None and held.http_actions != current,
            current,
        )

    def _config_behind(self, watch_id: str, held: HeldConfig | None = None) -> bool:
        """The watch's own config, the home's library, the home map, its
        user's client certificate or its addresses moved since it was last
        told, or its own report on this poll says it does not have them: any
        of them earns an empty reply carrying the new values."""
        return (
            self._watch_config_behind(watch_id, held)
            or self._http_actions_behind(watch_id, held)
            or self._home_map_behind(watch_id)
            or self._timers_behind(watch_id)
            or self._favorites_behind(watch_id)
            or self._family_book_behind(watch_id)
            or self._pad_show_due(watch_id)
            or self._alerts_behind(watch_id)
            or (self._live_watts is not None and self._live_watts.wake_due(watch_id))
            or self._client_certificate_behind(watch_id, held)
            or self._addresses_behind(watch_id, held)
            or self._who_behind(watch_id, held)
            or self._move_wait_behind(watch_id)
        )

    def _note_config_baseline(self, watch_id: str) -> None:
        """_note_watch_config_baseline, and the same for the library, the
        home map, the client certificate and the addresses."""
        self._note_watch_config_baseline(watch_id)
        if watch_id not in self._http_actions_sent:
            current = self.http_actions_revision()
            if current is not None:
                self._http_actions_sent[watch_id] = current
        if watch_id not in self._home_map_sent:
            current = self._home_map_baseline()
            if current is not None:
                self._home_map_sent[watch_id] = current
        if watch_id not in self._timers_sent and self._timed_actions is not None:
            self._timers_sent[watch_id] = int(self._timed_actions.rev)
        if watch_id not in self._favorites_sent and self._light_favorites is not None:
            self._favorites_sent[watch_id] = int(self._light_favorites.rev)
        if watch_id not in self._family_book_sent and self._family_book is not None:
            self._family_book_sent[watch_id] = int(self._family_book.rev)
        if watch_id not in self._alerts_sent and self._tell_me_when is not None:
            self._alerts_sent[watch_id] = int(self._tell_me_when.rev(self._alerts_user_key(watch_id)))
        if watch_id not in self._client_certificate_sent:
            current = self._client_certificate_baseline(watch_id)
            if current is not None:
                self._client_certificate_sent[watch_id] = current
        if watch_id not in self._addresses_sent:
            current_hash = self.addresses_hash(watch_id)
            if current_hash is not None:
                self._addresses_sent[watch_id] = current_hash
        if watch_id not in self._move_wait_sent:
            waits = self.may_await_move(watch_id)
            if waits is not None:
                self._move_wait_sent[watch_id] = waits

    @callback
    def http_actions_changed(self, _revision: int) -> None:
        """Store listener: the library is the home's, so a change wakes every
        parked poll, each of which answers at once with the new revision.
        Waking leaves the waiters in place: the polls deliver, they are not
        superseded."""
        for watch_id in list(self._waiters):
            self.wake_watch(watch_id, renotify=False)

    # ── the home map on the poll ──────────────────────────────────────

    @callback
    def attach_home_map_store(self, store: Any) -> None:
        """Wire the home map store in for reading: its rev goes out on every
        reply with a body as ``home_map_rev``. The wake on a save is wired
        by setup, which adds home_map_changed as a store listener."""
        self._home_map_store = store

    def home_map_revision(self) -> int | None:
        """The stored map's rev. None with no store attached, with no map
        stored, or for a file that could not be read: the reply then leaves
        ``home_map_rev`` out."""
        store = self._home_map_store
        if store is None or not store.has_map:
            return None
        return int(store.rev)

    def home_sun(self) -> dict[str, float] | None:
        """Where the sun is, from ``sun.sun``, for the map's 3D views: its
        ``azimuth`` (degrees clockwise from north) and ``elevation`` (degrees
        over the horizon), at 1 decimal. None when Home Assistant has no sun
        entity or it holds no such numbers: the reply then leaves ``home_sun``
        out and the views draw their own fixed sun."""
        state = self.hass.states.get("sun.sun")
        if state is None:
            return None
        sun: dict[str, float] = {}
        for key in ("azimuth", "elevation"):
            value = state.attributes.get(key)
            if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
                return None
            sun[key] = round(float(value), 1)
        return sun

    def _home_map_baseline(self) -> int | None:
        """What to note for a watch before it parks: the rev, or 0 while no
        map is stored, so that the home's first map counts as news. None
        with no store or an unreadable file, which notes nothing."""
        store = self._home_map_store
        if store is None or not store.available:
            return None
        return int(store.rev) if store.has_map else 0

    def _home_map_behind(self, watch_id: str) -> bool:
        """True when the map's rev moved since the last reply this watch was
        handed with a body (or the baseline noted before it parked). The
        poll does not report the rev a watch holds, so this is once per
        save: a watch whose fetch fails hears again on its next reply with a
        body, which carries the rev anyway."""
        current = self.home_map_revision()
        if current is None:
            return False
        sent = self._home_map_sent.get(watch_id)
        return sent is not None and current != sent

    @callback
    def home_map_changed(self, _rev: int) -> None:
        """Store listener: the map is the home's, so any save (the iPhone's,
        the panel's) wakes every parked poll, each of which answers at once
        with the new ``home_map_rev``. Waking leaves the waiters in place:
        the polls deliver, they are not superseded."""
        for watch_id in list(self._waiters):
            self.wake_watch(watch_id, renotify=False)

    # ── timers on the poll ────────────────────────────────────────────

    @callback
    def attach_timed_actions(self, timed_actions: Any) -> None:
        """Wire the timers in: every reply with a body carries them as
        ``timers``. The wake on a change is wired by setup, which adds
        timed_actions_changed as a listener."""
        self._timed_actions = timed_actions

    def _timers_behind(self, watch_id: str) -> bool:
        """True when the timers changed since the last reply this watch was
        handed with a body (or the baseline noted before it parked)."""
        timers = self._timed_actions
        if timers is None:
            return False
        sent = self._timers_sent.get(watch_id)
        return sent is not None and int(timers.rev) != sent

    @callback
    def timed_actions_changed(self) -> None:
        """Timers listener: a start, change or end wakes every parked poll,
        each of which answers at once with the new ``timers``."""
        for watch_id in list(self._waiters):
            self.wake_watch(watch_id, renotify=False)

    # ── light favorites on the poll ───────────────────────────────────

    @callback
    def attach_light_favorites(self, favorites: Any) -> None:
        """Wire the favorites in: every reply with a body carries them as
        ``light_favorites``. Setup adds light_favorites_changed as a
        listener for the wake."""
        self._light_favorites = favorites

    def _favorites_behind(self, watch_id: str) -> bool:
        favorites = self._light_favorites
        if favorites is None:
            return False
        sent = self._favorites_sent.get(watch_id)
        return sent is not None and int(favorites.rev) != sent

    @callback
    def light_favorites_changed(self) -> None:
        """Favorites listener: a save, rename or delete wakes every parked
        poll, each of which answers at once with the new lists."""
        for watch_id in list(self._waiters):
            self.wake_watch(watch_id, renotify=False)

    # ── the family book on the poll ───────────────────────────────────

    @callback
    def attach_family_book(self, book: Any) -> None:
        """Wire the family book in: every reply with a body carries its number
        as ``family_book``, never a name or a line of it. Setup adds
        family_book_changed as a listener for the wake."""
        self._family_book = book

    def _family_book_behind(self, watch_id: str) -> bool:
        book = self._family_book
        if book is None:
            return False
        sent = self._family_book_sent.get(watch_id)
        return sent is not None and int(book.rev) != sent

    @callback
    def family_book_changed(self) -> None:
        """Book listener: a tick or a change wakes every parked poll, each of
        which answers at once with the new number."""
        for watch_id in list(self._waiters):
            self.wake_watch(watch_id, renotify=False)

    # ── what the home shows on an iPad ────────────────────────────────

    @callback
    def attach_pad_show(self, pad_show: Any) -> None:
        """Wire it in: what waits for an iPad rides the replies to it, and
        wakes its poll and no other."""
        self._pad_show = pad_show
        pad_show.bind(is_polling=self.is_polling, wake=self.wake_watch)

    def _pad_show_due(self, watch_id: str) -> bool:
        return self._pad_show is not None and self._pad_show.is_due(watch_id)

    # ── live watts on the poll ────────────────────────────────────────

    @callback
    def attach_live_watts(self, live_watts: Any) -> None:
        """Wire live watts in: it reads each session's entities and wakes
        a session's parked poll; every reply with a body carries ``watts``."""
        self._live_watts = live_watts
        live_watts.bind(
            lambda: ((watch_id, session.entities) for watch_id, session in self._sessions.items()),
            self.wake_watch,
        )

    @property
    def live_watts(self) -> Any | None:
        """The links ``power_get`` reads (live_watts.py), None before setup."""
        return self._live_watts

    # ── Tell me when on the poll ──────────────────────────────────────

    @callback
    def attach_tell_me_when(self, tell_me_when: Any) -> None:
        """Wire the alerts in: every reply with a body carries the device's
        user's as ``alerts``. Setup adds tell_me_changed as a listener for the
        wake."""
        self._tell_me_when = tell_me_when

    def _alerts_user_key(self, watch_id: str) -> str:
        """Whose alerts a device sees: its bound user's, else its own
        (``tell_me_when.user_key``)."""
        return self._bound_user(watch_id) or f"device:{watch_id}"

    def _alerts_behind(self, watch_id: str) -> bool:
        """True when the device's user's alerts changed since the last reply
        it was handed with a body (or the baseline noted before it parked)."""
        tell_me_when = self._tell_me_when
        if tell_me_when is None:
            return False
        sent = self._alerts_sent.get(watch_id)
        return sent is not None and int(tell_me_when.rev(self._alerts_user_key(watch_id))) != sent

    @callback
    def tell_me_changed(self, user_key: str) -> None:
        """Alerts listener: one person's list changed, so the parked polls of
        that person's devices answer at once with the new ``alerts``. Other
        people's polls stay parked."""
        for watch_id in list(self._waiters):
            if self._alerts_user_key(watch_id) == user_key:
                self.wake_watch(watch_id, renotify=False)

    # ── the bound user's client certificate on the poll ───────────────

    @callback
    def attach_client_certificate_store(
        self, store: Any, user_of: Callable[[str], str | None]
    ) -> None:
        """Wire the client certificate store in for reading, with
        ``user_of(watch_id)``, the Home Assistant user a device is bound to.
        The wake on a change is wired by setup, which adds
        client_certificate_changed as a store listener."""
        self._client_certificate_store = store
        self._user_of = user_of

    def _bound_user(self, watch_id: str) -> str | None:
        if self._user_of is None:
            return None
        try:
            return self._user_of(watch_id)
        except Exception:  # noqa: BLE001 (a failed lookup must not fail the poll)
            _LOGGER.debug("No bound user for %s", watch_id, exc_info=True)
            return None

    def client_certificate_revision(self, watch_id: str) -> int | None:
        """The revision of the certificate record of the user this device is
        bound to. None with no store, no bound user, no record for that user
        or an unreadable file: the reply then leaves the field out."""
        store = self._client_certificate_store
        if store is None:
            return None
        user_id = self._bound_user(watch_id)
        if user_id is None:
            return None
        return store.revision(user_id)

    def _client_certificate_baseline(self, watch_id: str) -> int | None:
        """What to note for a watch before it parks: the revision, or 0
        for a device whose user has no record yet, so that a phone's first
        hand-over counts as news. None with no store, an unreadable file or
        no bound user, which notes nothing."""
        current = self.client_certificate_revision(watch_id)
        if current is not None:
            return current
        store = self._client_certificate_store
        if store is None or not store.available or self._bound_user(watch_id) is None:
            return None
        return 0

    def _client_certificate_behind(
        self, watch_id: str, held: HeldConfig | None = None
    ) -> bool:
        """True when the user's record moved since the last reply this
        watch was handed with a body (or the baseline noted before it
        parked), or the watch's own report lags it (see _held_behind). A
        watch with nothing noted and nothing reported is not behind: its
        next reply with a body carries the field anyway."""
        current = self.client_certificate_revision(watch_id)
        if current is None:
            return False
        sent = self._client_certificate_sent.get(watch_id)
        if sent is not None and current != sent:
            return True
        return held is not None and self._held_behind(
            watch_id,
            "client_certificate",
            held.client_certificate is not None and held.client_certificate != current,
            current,
        )

    @callback
    def client_certificate_changed(self, user_id: str) -> None:
        """Store listener: a user's certificate changed, so every parked
        poll of a device bound to that user answers at once with the new
        revision. Other users' polls stay parked."""
        for watch_id in list(self._waiters):
            if self._bound_user(watch_id) == user_id:
                self.wake_watch(watch_id, renotify=False)

    # ── the device's addresses on the poll ────────────────────────────

    @callback
    def attach_addresses(self, addresses_of: Callable[[str], str | None]) -> None:
        """Wire in ``addresses_of(watch_id)``, the hash of that device's
        address record (watch_addresses.addresses_hash_for), a watch's or an
        iPhone's, or None for an id that gets none. Its value goes out on
        every reply with a body as ``addresses``. The wake on a set is the
        setter's (watch_addresses.update_device_addresses)."""
        self._addresses_of = addresses_of

    def addresses_hash(self, watch_id: str) -> str | None:
        """The device's addresses hash, or None with nothing attached, for
        an unknown id, or when the lookup fails: the reply then leaves the
        field out."""
        if self._addresses_of is None:
            return None
        try:
            return self._addresses_of(watch_id)
        except Exception:  # noqa: BLE001 (a failed lookup must not fail the poll)
            _LOGGER.debug("No addresses hash for %s", watch_id, exc_info=True)
            return None

    def _addresses_behind(self, watch_id: str, held: HeldConfig | None = None) -> bool:
        """True when the hash moved since the last reply this watch was
        handed with a body (or the baseline noted before it parked), or the
        watch's own report lags it (see _held_behind)."""
        current = self.addresses_hash(watch_id)
        if current is None:
            return False
        sent = self._addresses_sent.get(watch_id)
        if sent is not None and current != sent:
            return True
        return held is not None and self._held_behind(
            watch_id,
            "addresses",
            held.addresses is not None and held.addresses != current,
            current,
        )

    # ── who uses the device, on the poll ──────────────────────────────

    @callback
    def attach_who(self, who_of: Callable[[str], dict[str, Any] | None]) -> None:
        """Wire in ``who_of(watch_id)``: its way with a ``hash``, or None for a
        device that has none (``WhoBook.wire``)."""
        self._who_of = who_of

    @callback
    def who_changed(self) -> None:
        for carried in self._held_repeated.values():
            carried.pop("who", None)
        for watch_id in list(self._waiters):
            self.wake_watch(watch_id)

    def _who(self, watch_id: str, held: HeldConfig | None) -> dict[str, Any] | None:
        """What a poll that holds another way is to get."""
        if self._who_of is None or held is None or held.who is None:
            return None
        current = self._who_of(watch_id)
        return current if current is not None and current["hash"] != held.who else None

    def _who_behind(self, watch_id: str, held: HeldConfig | None) -> bool:
        current = self._who(watch_id, held)
        return current is not None and self._held_behind(watch_id, "who", True, current["hash"])

    # ── the wait for the iPhone's move on the poll ───────────────────

    @callback
    def attach_move_wait(self, may_await_move: Callable[[str], bool | None]) -> None:
        """Wire in ``may_await_move(watch_id)``, the store's rule for a watch
        and None for any other id. Its value goes out on every reply with a
        body. The wake when a person ends the wait is the caller's."""
        self._move_wait_of = may_await_move

    def may_await_move(self, watch_id: str) -> bool | None:
        """The value for a reply, or None to leave the field out: nothing
        attached, not a watch, or a lookup that failed."""
        if self._move_wait_of is None:
            return None
        try:
            return self._move_wait_of(watch_id)
        except Exception:  # noqa: BLE001 (a failed lookup must not fail the poll)
            _LOGGER.debug("No move wait for %s", watch_id, exc_info=True)
            return None

    @callback
    def attach_stored_metadata(
        self, stored_metadata: Callable[[str], dict[str, Any] | None]
    ) -> None:
        """Wire in ``stored_metadata(watch_id)``, the store's copy of what a
        device last reported. It goes out on every reply with a body."""
        self._stored_metadata_of = stored_metadata

    def stored_metadata(self, watch_id: str) -> dict[str, Any] | None:
        """The value for a reply, or None to leave the field out: nothing
        attached, an unknown id, or a lookup that failed."""
        if self._stored_metadata_of is None:
            return None
        try:
            return self._stored_metadata_of(watch_id)
        except Exception:  # noqa: BLE001 (a failed lookup must not fail the poll)
            _LOGGER.debug("No stored metadata for %s", watch_id, exc_info=True)
            return None

    def _move_wait_behind(self, watch_id: str) -> bool:
        """True when the value changed since the last reply with a body (or
        the baseline noted before the watch parked)."""
        current = self.may_await_move(watch_id)
        if current is None:
            return False
        sent = self._move_wait_sent.get(watch_id)
        return sent is not None and current != sent

    # ── the watch's voice list on the poll ────────────────────────────

    @callback
    def attach_watch_voices_store(self, store: Any) -> None:
        """Wire the voice list store in, for the `voices_wanted` question."""
        self._watch_voices_store = store

    def _voices_wanted(self, watch_id: str, voices_hash: str | None) -> bool:
        """True when the poll carried a hash and it is not the stored one
        (or nothing is stored). False with no hash, from a watch that does
        not report its voices, and with no store attached."""
        if voices_hash is None or self._watch_voices_store is None:
            return False
        return bool(self._watch_voices_store.wants(watch_id, voices_hash))

    @callback
    def async_add_session_listener(self, cb: callback) -> callback:
        """Register a callback fired when sessions change. Returns unsubscribe.

        "Change" means a session appears or goes away, or a session's entity
        list moves. A plain poll that changes neither fires nothing: use
        async_add_poll_listener for per-poll values.
        """
        self._session_callbacks.append(cb)

        @callback
        def _unsub() -> None:
            self._session_callbacks.remove(cb)

        return _unsub

    @callback
    def async_add_poll_listener(self, cb: Callable[[str], None]) -> callback:
        """Register a callback fired with the watch_id on every poll.

        For values that move on each poll (last seen, poll interval). A
        foreground watch polls many times a minute, so a listener that writes
        entity state should throttle itself. Returns unsubscribe.
        """
        self._poll_callbacks.append(cb)

        @callback
        def _unsub() -> None:
            self._poll_callbacks.remove(cb)

        return _unsub

    @callback
    def _fire_session_callbacks(self) -> None:
        """Notify all session listeners.

        Iterates a copy so a listener may unsubscribe itself mid-dispatch, and
        isolates each listener so one raising entity cannot turn every poll
        into a 500 for every watch.
        """
        for cb in list(self._session_callbacks):
            try:
                cb()
            except Exception:  # noqa: BLE001 — one bad listener must not break sync
                _LOGGER.exception("Session listener %s raised", cb)

    @callback
    def _fire_poll_callbacks(self, watch_id: str) -> None:
        """Notify poll listeners, isolated the same way as session listeners."""
        for cb in list(self._poll_callbacks):
            try:
                cb(watch_id)
            except Exception:  # noqa: BLE001
                _LOGGER.exception("Poll listener %s raised", cb)

    @callback
    def _rebuild_watcher_index(self, watch_id: str) -> None:
        """Rebuild the entity→watcher reverse index for a session.

        Call after session entity set or template deps change.
        """
        # Remove old entries for this watcher
        self._remove_watcher_index(watch_id)

        session = self._sessions.get(watch_id)
        if session is None:
            return
        session.template_deps_moved = False

        # Index direct entity subscriptions
        for entity_id in session.entities:
            self._entity_to_watchers.setdefault(entity_id, set()).add(watch_id)

        # Index template entity deps
        has_domain_deps = False
        has_all_states = False
        for deps in session.template_deps.values():
            for entity_id in deps.entities:
                self._entity_to_watchers.setdefault(entity_id, set()).add(watch_id)
            if deps.domains:
                has_domain_deps = True
            if deps.all_states:
                has_all_states = True

        if has_domain_deps:
            self._domain_watchers.add(watch_id)
        if has_all_states:
            self._wake_all_watchers.add(watch_id)

    @callback
    def _remove_watcher_index(self, watch_id: str) -> None:
        """Remove a watcher from all reverse indexes."""
        empty_keys = []
        for entity_id, watchers in self._entity_to_watchers.items():
            watchers.discard(watch_id)
            if not watchers:
                empty_keys.append(entity_id)
        for key in empty_keys:
            del self._entity_to_watchers[key]
        self._domain_watchers.discard(watch_id)
        self._wake_all_watchers.discard(watch_id)

    @callback
    def _wake_watchers_for_entity(self, entity_id: str) -> None:
        """Wake only the long-poll waiters that care about this entity."""
        domain = entity_id.split(".", 1)[0] if "." in entity_id else ""
        to_wake: set[str] = set()

        # Direct entity subscribers
        watchers = self._entity_to_watchers.get(entity_id)
        if watchers:
            to_wake.update(watchers)

        # Sessions with domain-level template deps (check each)
        for wid in self._domain_watchers:
            session = self._sessions.get(wid)
            if session is None:
                continue
            for deps in session.template_deps.values():
                if domain in deps.domains:
                    to_wake.add(wid)
                    break

        # Sessions with all_states template deps
        to_wake.update(self._wake_all_watchers)

        for wid in to_wake:
            waiter = self._waiters.get(wid)
            if waiter is not None:
                waiter.set()

    @callback
    def _wake_all_waiters(self) -> None:
        """Release every parked long-poll so it exits (ownership check fails)."""
        waiters = list(self._waiters.values())
        self._waiters.clear()
        for waiter in waiters:
            waiter.set()

    @callback
    def async_shutdown(self) -> None:
        """Clean up listeners."""
        self._closed = True
        if self._unsub_state_changed is not None:
            self._unsub_state_changed()
            self._unsub_state_changed = None
        for session in self._sessions.values():
            if session.template_wake is not None:
                session.template_wake.cancel()
                session.template_wake = None
        self._wake_all_waiters()

    @property
    def events_per_minute(self) -> float:
        """Return the number of state change events in the last 60 seconds."""
        if not self._event_times:
            return 0.0
        cutoff = self.hass.loop.time() - 60
        count = 0
        for t in reversed(self._event_times):
            if t < cutoff:
                break
            count += 1
        return float(count)

    @callback
    def async_prune_idle_sessions(self) -> None:
        """Drop sessions whose last_seen is older than SESSION_TTL.

        Public wrapper around `_prune_sessions` for callers outside this
        module — specifically the periodic timer in __init__.py. Pruning
        otherwise only runs on the inbound delta path (handle_long_poll),
        which means when every watch goes idle simultaneously the count of
        active sessions stays "stuck" at its last value until something polls
        again. A periodic tick fixes that.
        """
        self._prune_sessions()

    @callback
    def async_force_resync(self) -> None:
        """Clear all sessions. Each device sends its entity list again on its
        next poll and resumes from its own cursor, so nothing is missed and
        no full snapshot is forced (``services.yaml`` says the same)."""
        self._sessions.clear()
        self._entity_to_watchers.clear()
        self._domain_watchers.clear()
        self._wake_all_watchers.clear()
        self._wake_all_waiters()
        self._fire_session_callbacks()

    @callback
    def attach_device_check(self, device_known: Callable[[str], bool]) -> None:
        """Wire in the question "does this device still have a secret here".

        A poll authenticates before it reaches the coordinator, and the view
        awaits a user check in between. A device removed during that await
        would otherwise open a fresh session after `drop_session` cleared it,
        and get one more reply with a body. With this attached, such a poll
        gets a bodiless 204 and leaves nothing behind.
        """
        self._device_known = device_known

    @callback
    def drop_session(self, watch_id: str) -> bool:
        """Forget everything held here for a device that is being removed.

        Called by both removal paths (HA's device page and the panel's Forget)
        before the device's secret and registry entry go. Without it the
        session stayed in `real_sessions` until SESSION_TTL ran out, and in
        that window any session listener saw a watch whose entities had just
        been deleted and added them back, re-creating the device as an empty
        shell with no secret behind it.

        The parked poll is released the way a superseded one is: its waiter
        is taken out of `_waiters` before it is set, so the poll fails its
        ownership check and ends with a bodiless 204. Taking it out first also
        means the store saves that follow (the watch config's `forget_owner`,
        the complication release) find no waiter to wake, so the removed
        device is never handed one more reply with a body.

        Returns whether a session existed. Session listeners fire when one
        did, so the counts on the diagnostic sensors drop at once.
        """
        dropped = self._sessions.pop(watch_id, None)
        had_session = dropped is not None
        if dropped is not None and dropped.template_wake is not None:
            # Its timer would otherwise wake, and clear the handle of, a
            # session paired again under the same id.
            dropped.template_wake.cancel()
            dropped.template_wake = None
        waiter = self._waiters.pop(watch_id, None)
        if waiter is not None:
            waiter.set()  # parked poll re-checks ownership and exits with a 204
        self._remove_watcher_index(watch_id)
        self._last_poll_at.pop(watch_id, None)
        self._token_notified.pop(watch_id, None)
        self._token_repeated.pop(watch_id, None)
        self._token_notified_at.pop(watch_id, None)
        self._just_paired.discard(watch_id)
        self._watch_config_sent.pop(watch_id, None)
        self._http_actions_sent.pop(watch_id, None)
        self._home_map_sent.pop(watch_id, None)
        self._timers_sent.pop(watch_id, None)
        self._favorites_sent.pop(watch_id, None)
        self._family_book_sent.pop(watch_id, None)
        self._alerts_sent.pop(watch_id, None)
        if self._live_watts is not None:
            self._live_watts.forget(watch_id)
        self._client_certificate_sent.pop(watch_id, None)
        self._addresses_sent.pop(watch_id, None)
        self._move_wait_sent.pop(watch_id, None)
        self._held_repeated.pop(watch_id, None)
        if self._pad_show is not None:
            self._pad_show.forget(watch_id)
        # A device paired again under the same id is a first sync again.
        self._first_sync_logged.discard(watch_id)
        self._whole_held.pop(watch_id, None)
        if had_session:
            self._fire_session_callbacks()
        return had_session

    async def handle_poll(
        self,
        watch_id: str,
        since: str | int | None,
        config_hash: str,
        entities: list[str] | None,
        timeout: int,
        force_delta: bool = False,
        battery_threshold: int = 20,
        summary_entities: dict[str, list[str]] | None = None,
        slim: bool = False,
        compact: bool = False,
        attribute_diffs: bool = False,
        include_summary: bool = False,
        templates: dict[str, str] | None = None,
        template_have: dict[str, str] | None = None,
        template_caller: str | None = None,
        custom_entity_ids: list[str] | None = None,
        complications_token: int | None = None,
        complications_seen: int | None = None,
        voices_hash: str | None = None,
        held: HeldConfig | None = None,
        lean: bool = False,
        caps_hash: str | None = None,
        epoch: str | None = None,
        attrs_reset: bool = False,
        whole_entities: list[str] | None = None,
    ) -> tuple[int, dict[str, Any] | None]:
        """Handle a single long-poll request.

        ``whole_entities`` are the entities of live tiles, read only beside
        ``entities`` and those the device's user may read (the view sees to
        that). On a slim poll they keep every attribute (`_whole_attributes`),
        for this session alone, and one that is new in the list is sent at once
        with its full set, changed or not, so a sheet that opens has it.
        ``entities`` with no such list clears it.

        ``complications_token`` is the custom-complication store token the
        watch last applied (None from apps that predate it). It is recorded
        as the watch's ack, and every reply with a body carries the owner's
        current token as ``complications_token`` so the watch can pull only
        when the two differ.

        ``complications_seen`` is the same number from an iPhone
        (``phone_complications_wake``): the token it holds, never recorded as
        an ack, since only the phone's complication sync acks. It is compared
        as a watch's report is, so a commit wakes the phone's parked poll
        with the new token once, and a phone whose report lags is told at
        once, and the phone pulls only then.

        Every reply with a body also carries ``watch_config``: the signer's
        revision of every kind in DELTA_WATCH_CONFIG_KINDS (0 for a kind with
        no record), so the watch pulls a kind through ``watch_config_get`` when
        its revision is above the one it applied.

        Beside it, ``watch_config_hashes`` ({kind: short hash}): the first 16
        hex digits of each kind's stored SHA-256 (``short_hash`` in
        ``watch_config_store.py``), the same value the signed get returns as
        ``short_hash``. A kind with no record, or a record with no hash, is
        left out. A revision can repeat after Home Assistant is restored
        from a backup; the hash of a different document does not, so a
        watch that reads it pulls a kind when the revision or the hash
        differs from what it holds. Older watches ignore the key. A lean reply
        carries it whole too (see ``_lean_reply``).

        Beside them, once the home has a map (``home_map_store.py``),
        ``home_map_rev``: the map's rev, the ``rev`` the signed
        ``home_map_get`` returns. A watch fetches the map again when it is
        not the one it holds. Left out while no map is stored or its file
        could not be read. Any save wakes every parked poll, which answers at
        once with the new number, once per save. A lean reply carries it
        whole, since the poll does not report it. Older watches ignore the
        key. Beside it, ``home_sun``: where the sun is (``home_sun``), left
        out with no map or no sun entity.

        An entity removed from Home Assistant (deleted, or renamed to another
        id) is an event like any other change: ``state`` ``unavailable``, the
        attributes it last had, and ``removed: true`` beside them (in the
        compact form too). A watch that predates the field shows an
        unavailable tile; one that reads it knows the entity is gone rather
        than offline. The entity coming back is an ordinary change without
        ``removed``. A full snapshot leaves a missing entity out, as before.

        ``voices_hash`` is the watch's hash of its installed speech voices
        (see ``watch_voices_store.voices_hash``), None from a watch that does
        not report them. When it is not the stored hash, a reply with a body
        carries ``voices_wanted: true`` and the watch sends its list with
        ``watch_voices_put``. The question never wakes or holds a poll: it
        rides the next reply with a body, and a voice list changes only when
        the user installs or removes a voice.

        Every reply with a body also names the home's HTTP action library
        revision as ``http_actions`` (0 for none) and, once there is a
        library, ``http_actions_hash`` beside it: the first 16 hex digits of
        the public list's hash (``HTTPActionsStore.short_hash``), the list a
        device holds and the ``hash`` the signed ``http_actions_get``
        returns. Like ``watch_config_hashes`` it is there for a revision
        repeated after a restore from a backup, and a lean reply carries it
        whole. Older apps ignore the key.

        Once the Home Assistant user the device is bound to has a client
        certificate record, every reply with a body also carries
        ``client_certificate``: that record's revision. The watch fetches the
        certificate with ``client_certificate_get`` when the number moves
        past the one it saw, and a change wakes the parked polls of that
        user's devices.

        A reply with a body also carries ``addresses``: the hash of the
        polling device's address record
        (``watch_addresses.AddressRecord.hash``), the ``hash`` the signed
        ``addresses_get`` returns. A watch and an iPhone polling for its own
        pages get it alike, and each pulls its addresses when it differs from
        the one it holds. A set from the panel or the device wakes its parked
        poll; a change to Home Assistant's own Network settings moves the
        hash on its own and the next poll finds it.

        A reply with a body to a watch also carries ``may_await_move``: whether
        its iPhone may still move its setup here, the rule that refuses its
        seed ``awaiting_move`` (``watch_move_may_still_come``). A watch holding
        back its seeds after that refusal seeds again as soon as this is
        false. A person ending the wait wakes its parked poll, and any other
        change earns one empty reply on the next poll. A lean reply carries it
        whole, as the poll does not report it. Older apps ignore the key.

        A reply with a body also carries ``stored_metadata``: what Home
        Assistant holds of the polling device's own report
        (``WidgetSecretStore.stored_metadata``). A device whose report differs
        sends ``update_metadata`` again. Whole on a lean reply too. Older apps
        ignore the key.

        ``held`` is what the device says it holds of those values (see
        HeldConfig), the addresses hash included. A poll whose report lags a current number is
        answered at once with an empty reply carrying it, like a poll whose
        last reply predates the change, once per value. It is how a hint
        lost in a half-open connection reaches the device on its next poll.
        A watch config kind it reports at the stored revision counts as a
        confirmed delivery, as a ``watch_config_get`` from that revision does.

        ``lean`` (the ``delta_lean`` capability) shapes every reply with a
        body down to what the device does not already hold (see
        ``_lean_reply``). ``caps_hash`` is the hash of the capability list it
        holds and ``epoch`` the epoch its cursor came from; both are read
        only on a lean poll.
        """
        if self._pad_show is not None:
            self._pad_show.poll_begins(watch_id)
        # A device removed while its request was in flight: no session, no
        # stamps, no body.
        if self._device_known is not None and not self._device_known(watch_id):
            return 204, None
        self._last_poll_at[watch_id] = self.hass.loop.time()
        store = self._complication_store
        if store is not None and complications_token is not None:
            store.set_applied_token(watch_id, complications_token)
        # What the device says it holds: the watch's ack, else the phone's
        # token, which is no ack.
        held_token = complications_token if complications_token is not None else complications_seen
        reported = held or HeldConfig()
        self._confirm_held_watch_config(watch_id, reported)
        status, body = await self._handle_poll_inner(
            watch_id=watch_id,
            since=since,
            config_hash=config_hash,
            entities=entities,
            timeout=timeout,
            force_delta=force_delta,
            battery_threshold=battery_threshold,
            summary_entities=summary_entities,
            slim=slim,
            compact=compact,
            attribute_diffs=attribute_diffs,
            include_summary=include_summary,
            templates=templates,
            template_have=template_have,
            template_caller=template_caller,
            custom_entity_ids=custom_entity_ids,
            applied_complications_token=held_token,
            held=held,
            lean=lean,
            epoch=epoch,
            attrs_reset=attrs_reset,
            whole_entities=whole_entities,
        )
        if body is not None:
            self._stamp_reply(watch_id, body, reported, held_token, voices_hash)
            if lean:
                self._lean_reply(body, reported, held_token, caps_hash, epoch)
            else:
                # A new watch's first poll of a connection is not lean yet
                # (it has not seen `delta_lean`), and its next one names
                # this epoch. Older apps ignore the key.
                body["epoch"] = self._epoch
        return status, body

    def _stamp_reply(
        self,
        watch_id: str,
        body: dict[str, Any],
        reported: HeldConfig,
        applied_token: int | None,
        voices_hash: str | None,
    ) -> None:
        """Put the config numbers on a reply with a body, and record what it
        carried (see HeldConfig)."""
        token = self.complications_token(watch_id)
        if token is not None:
            body["complications_token"] = token
            self._note_complications_notified(watch_id, token, applied_token)
        revisions = self.watch_config_revisions(watch_id)
        if revisions is not None:
            body["watch_config"] = revisions
            self._watch_config_sent[watch_id] = revisions
            self._note_held(
                watch_id, "watch_config", reported.watch_config_lags(revisions), revisions
            )
            # Beside the revisions, never in place of them: older watches
            # read only `watch_config`. Not recorded in _watch_config_sent.
            hashes = self.watch_config_hashes(watch_id)
            if hashes is not None:
                body["watch_config_hashes"] = hashes
        # The home map's rev, which comes with the pages: the watch fetches
        # the map with home_map_get when it is not the one it holds. Left out
        # while no map is stored. Recorded, so a poll woken by a save can
        # tell the rev is news (_home_map_behind).
        map_revision = self.home_map_revision()
        if map_revision is not None:
            body["home_map_rev"] = map_revision
            self._home_map_sent[watch_id] = map_revision
            # Beside the rev, whole on a lean reply too. It rides the replies
            # that go out anyway and wakes no poll of its own: the sun moves
            # slowly.
            sun = self.home_sun()
            if sun is not None:
                body["home_sun"] = sun
        timers = self._timed_actions
        if timers is not None:
            # Whole on every reply with a body, lean ones too, an empty
            # object when none run, so a device drops a ring the moment its
            # timer ends.
            body["timers"] = timers.snapshot()
            self._timers_sent[watch_id] = int(timers.rev)
        favorites = self._light_favorites
        if favorites is not None:
            # Whole on every reply with a body, an empty object when none.
            body["light_favorites"] = favorites.snapshot()
            self._favorites_sent[watch_id] = int(favorites.rev)
        book = self._family_book
        if book is not None:
            # Lean replies too: the poll does not say which one it holds.
            body["family_book"] = int(book.rev)
            self._family_book_sent[watch_id] = int(book.rev)
        if self._pad_show is not None:
            # Lean replies too.
            self._pad_show.stamp(watch_id, body)
        live_watts = self._live_watts
        session = self._sessions.get(watch_id)
        if live_watts is not None and session is not None:
            # Lean replies too. Left out for a device with no linked entity.
            watts = live_watts.watts_for(watch_id, session.entities)
            if watts is not None:
                body["watts"] = watts
        tell_me_when = self._tell_me_when
        if tell_me_when is not None:
            # Lean replies too, `{"rev", "on": [], "broken": 0}` with no
            # alerts, so a device clears its bells. Only this device's user's.
            alerts = tell_me_when.snapshot(self._alerts_user_key(watch_id))
            body["alerts"] = alerts
            self._alerts_sent[watch_id] = int(alerts["rev"])
        library_revision = self.http_actions_revision()
        if library_revision is not None:
            body["http_actions"] = library_revision
            self._http_actions_sent[watch_id] = library_revision
            self._note_held(
                watch_id,
                "http_actions",
                reported.http_actions is not None
                and reported.http_actions != library_revision,
                library_revision,
            )
            # Beside the revision, never in place of it, as for
            # `watch_config_hashes`: older apps read only `http_actions`.
            library_hash = self.http_actions_hash()
            if library_hash is not None:
                body["http_actions_hash"] = library_hash
        certificate_revision = self.client_certificate_revision(watch_id)
        if certificate_revision is not None:
            body["client_certificate"] = certificate_revision
            self._client_certificate_sent[watch_id] = certificate_revision
            self._note_held(
                watch_id,
                "client_certificate",
                reported.client_certificate is not None
                and reported.client_certificate != certificate_revision,
                certificate_revision,
            )
        addresses = self.addresses_hash(watch_id)
        if addresses is not None:
            body["addresses"] = addresses
            self._addresses_sent[watch_id] = addresses
            self._note_held(
                watch_id,
                "addresses",
                reported.addresses is not None and reported.addresses != addresses,
                addresses,
            )
        who = self._who(watch_id, reported)
        if who is not None:
            body["who"] = who
            self._note_held(watch_id, "who", True, who["hash"])
        waits = self.may_await_move(watch_id)
        if waits is not None:
            body["may_await_move"] = waits
            self._move_wait_sent[watch_id] = waits
        stored = self.stored_metadata(watch_id)
        if stored is not None:
            body["stored_metadata"] = stored
        if self._voices_wanted(watch_id, voices_hash):
            body["voices_wanted"] = True

    def _lean_reply(
        self,
        body: dict[str, Any],
        reported: HeldConfig,
        applied_token: int | None,
        caps_hash: str | None,
        epoch: str | None,
    ) -> None:
        """Shape a stamped reply for a lean poll: leave out what the device
        already holds, so a quiet reply is little more than its cursor.

        * ``capabilities`` only when the poll's ``caps_hash`` is not the
          server's, and then with ``caps_hash``.
        * ``need_entities`` and ``resync_required`` only when true, and
          ``events`` only when there are some. ``next_cursor`` always.
        * Each config number, and the ``addresses`` hash, only when it
          differs from what the poll reported holding; ``watch_config`` names
          only the kinds that differ.
        * ``watch_config_hashes`` always whole, as a full reply carries it:
          the watch does not report the hashes it holds. The same for
          ``http_actions_hash``, and for ``home_map_rev``, ``may_await_move``
          and ``stored_metadata``, which the poll does not report either.
        * ``epoch`` only when the poll's is not this coordinator's.

        The device fills a missing number in from the request it sent, so
        what reaches the rest of the app reads like a full reply.
        """
        if caps_hash == self._caps_hash:
            body.pop("capabilities", None)
        else:
            body["caps_hash"] = self._caps_hash
        for key in ("need_entities", "resync_required"):
            if body.get(key) is False:
                del body[key]
        if not body.get("events"):
            body.pop("events", None)
        revisions = body.get("watch_config")
        if revisions is not None:
            held_revisions = reported.watch_config or {}
            changed = {
                kind: revision
                for kind, revision in revisions.items()
                if held_revisions.get(kind) != revision
            }
            if changed:
                body["watch_config"] = changed
            else:
                del body["watch_config"]
        # `watch_config_hashes` and `http_actions_hash` stay whole: the watch
        # reports no hashes on its poll, so the server cannot tell which it
        # already holds, and a restore from a backup can repeat a revision
        # under a new document.
        for key, held_value in (
            ("http_actions", reported.http_actions),
            ("client_certificate", reported.client_certificate),
            ("addresses", reported.addresses),
            ("complications_token", applied_token),
        ):
            if key in body and body[key] == held_value:
                del body[key]
        if epoch != self._epoch:
            body["epoch"] = self._epoch

    def _confirm_held_watch_config(self, watch_id: str, reported: HeldConfig) -> None:
        """A kind the device reports holding at the stored revision is a
        confirmed delivery: the same mark ``watch_config_get`` makes for a get
        from the stored revision, which also clears an unreadable report about
        it. The store saves only when something moves."""
        held = reported.watch_config
        store = self._watch_config_store
        if not held or store is None:
            return
        current = self.watch_config_revisions(watch_id)
        if current is None:
            return
        for kind, revision in current.items():
            if revision > 0 and held.get(kind) == revision:
                try:
                    store.mark_delivered(watch_id, kind, revision, confirmed=True)
                except Exception:  # noqa: BLE001 (a mark must not fail the poll)
                    _LOGGER.debug(
                        "Could not mark %s %s delivered", watch_id, kind, exc_info=True
                    )

    async def _collect(
        self,
        session: WatchSession,
        since_cursor: int,
        *,
        slim: bool,
        compact: bool,
        attribute_diffs: bool,
        still_wanted: Callable[[], bool] | None = None,
    ) -> tuple[list[dict[str, Any]], int]:
        """The watch's entity changes past ``since_cursor`` and its templates
        whose value moved, with the cursor to hand back.

        ``still_wanted`` says, after the renders, whether this reply will go
        out (the poll still owns the watch's waiter). When it says no, the
        attribute baselines stay as they were, so the poll that took over
        sends these changes.

        The entities are scanned first and the renders awaited after, so the
        cursor never claims more than was scanned. A change during the renders
        is past that cursor: it reaches the next collect, which renders what
        depends on it. With no template due, this never gives up the loop.
        """
        changed_ids = self._changed_entity_ids(since_cursor)
        before: dict[str, tuple[Any, Any]] = {}
        events, cursor = self._collect_events(
            since_cursor=since_cursor,
            entities=session.entities,
            limit=MAX_EVENTS_PER_RESPONSE,
            slim=slim,
            compact=compact,
            session=session if attribute_diffs else None,
            attribute_diffs=attribute_diffs,
            before=before,
            whole=session.whole,
        )
        whole_settled: set[str] = set()
        if session.whole_due:
            carried = {event.get("entity_id") for event in events}
            whole_events, whole_settled = self._collect_whole(
                session, events, cursor, slim=slim, compact=compact,
                attribute_diffs=attribute_diffs, before=before,
            )
            carried.update(event["entity_id"] for event in whole_events)
            events.extend(whole_events)
            if whole_events and cursor <= since_cursor:
                # These come from the states now, not from the ring, so the
                # cursor may not have moved. It has to: a poll from an older
                # one is how a lost reply is seen. Nothing is skipped, as the
                # scan reached the newest change.
                self._cursor += 1
                cursor = self._cursor

        def settle() -> None:
            session.whole_due -= whole_settled
            for entity_id in whole_settled:
                if entity_id in carried:
                    session.held.sent[entity_id] = cursor
                else:
                    session.held.ids.add(entity_id)

        if not before:
            events.extend(await self._evaluate_templates(session, changed_ids=changed_ids))
            if whole_settled and (still_wanted is None or still_wanted()):
                settle()
            return events, cursor

        # The scan moved attribute baselines, as if this reply had reached the
        # device. Put them back while the templates render: a newer poll that
        # collects meanwhile, from the same cursor, must still see these
        # changes as unsent, and a poll cancelled or superseded here never
        # delivers them. They are set again only once this reply is the one
        # that goes out, and only where nobody moved them in between.
        after = _baselines_of(session, before)
        _set_baselines(session, before)
        events.extend(await self._evaluate_templates(session, changed_ids=changed_ids))
        if still_wanted is not None and not still_wanted():
            return events, cursor
        if whole_settled:
            settle()
        for entity_id, (attrs, state) in after.items():
            old_attrs, old_state = before[entity_id]
            if (
                session.last_sent_attrs.get(entity_id, _ATTR_DIFF_SENTINEL) is old_attrs
                and session.last_sent_state.get(entity_id, _ATTR_DIFF_SENTINEL) is old_state
            ):
                _set_baselines(session, {entity_id: (attrs, state)})
        return events, cursor

    def _collect_whole(
        self,
        session: WatchSession,
        events: list[dict[str, Any]],
        cursor: int,
        *,
        slim: bool,
        compact: bool,
        attribute_diffs: bool,
        before: dict[str, tuple[Any, Any]],
    ) -> tuple[list[dict[str, Any]], set[str]]:
        """An event, from the state now, for each entity whose whole attributes
        the device waits for (``session.whole_due``), and the ones this
        settles. One the scan just found is in ``events`` already, and one with
        no more than its slim attributes has nothing the device lacks. Nothing
        while the scan left changes behind: an older one would come after."""
        if not slim:
            return [], set(session.whole_due)
        if self._events and cursor < self._events[-1].cursor:
            return [], set()
        found = {event.get("entity_id") for event in events}
        out: list[dict[str, Any]] = []
        settled: set[str] = set()
        for entity_id in sorted(session.whole_due):
            state = None if entity_id in found else self.hass.states.get(entity_id)
            if state is not None:
                payload = self._payload_of(state)
                whole = self._whole_event_payload(payload)
                if (
                    whole["new_state"]["attributes"].keys()
                    > self._slim_event_payload(payload)["new_state"]["attributes"].keys()
                ):
                    if len(events) + len(out) >= MAX_EVENTS_PER_RESPONSE:
                        break
                    if compact:
                        whole = self._compact_event(whole)
                    if attribute_diffs:
                        before.setdefault(entity_id, _baselines_of(session, (entity_id,))[entity_id])
                        session.last_sent_attrs.pop(entity_id, None)
                        whole = self._apply_attribute_diff(whole, session, compact)
                    if whole is not None:
                        out.append(whole)
            settled.add(entity_id)
        return out, settled

    async def _handle_poll_inner(
        self,
        watch_id: str,
        since: str | int | None,
        config_hash: str,
        entities: list[str] | None,
        timeout: int,
        force_delta: bool = False,
        battery_threshold: int = 20,
        summary_entities: dict[str, list[str]] | None = None,
        slim: bool = False,
        compact: bool = False,
        attribute_diffs: bool = False,
        include_summary: bool = False,
        templates: dict[str, str] | None = None,
        template_have: dict[str, str] | None = None,
        template_caller: str | None = None,
        custom_entity_ids: list[str] | None = None,
        applied_complications_token: int | None = None,
        held: HeldConfig | None = None,
        lean: bool = False,
        epoch: str | None = None,
        attrs_reset: bool = False,
        whole_entities: list[str] | None = None,
    ) -> tuple[int, dict[str, Any] | None]:
        self._prune_sessions()
        session = self._sessions.get(watch_id)
        is_new_session = session is None
        if is_new_session:
            session = WatchSession(
                watch_id=watch_id, held=self._whole_held.setdefault(watch_id, WholeHeld())
            )
            self._sessions[watch_id] = session
            # Once per device while this server runs. A watch gets a new
            # session after every SESSION_TTL away (each wrist down), which
            # is no news.
            if watch_id not in self._first_sync_logged:
                self._first_sync_logged.add(watch_id)
                log_first_sync(self.hass, watch_id=watch_id)

        now = dt_util.utcnow()
        if not is_new_session:
            session.last_poll_interval = now - session.last_seen
        session.last_seen = session.held.last_seen = now
        session.poll_serial += 1
        claims = timeout > 0 and not force_delta
        if claims:
            session.poll_claim += 1
            # The poll this one replaces ends now and writes nothing.
            previous = self._waiters.get(watch_id)
            if previous is not None:
                previous.set()
        my_claim = session.poll_claim

        def current() -> bool:
            return session.poll_claim == my_claim

        session.template_caller = template_caller or template_guard.caller_for(None, watch_id)

        # Before the lists: what the last replies carried did or did not arrive.
        if session.held.sent and since is not None and since != "":
            since_cursor, invalid_since = self._parse_since(since=since, default_cursor=self._cursor)
            session.owe_whole(session.held.prove(-1 if invalid_since else since_cursor) & session.whole)

        # Session listeners (the diagnostic sensors, new-watch discovery) only
        # show which sessions exist and each one's entity list, so they run
        # when one of those moves rather than on every poll.
        sessions_changed = is_new_session
        if entities is not None:
            new_entities = {entity_id for entity_id in entities if isinstance(entity_id, str)}
            sessions_changed = sessions_changed or new_entities != session.entities
            session.entities = new_entities
            session.config_hash = config_hash
            session.entities_synced = True
            # A lean watch keeps its attribute cache across a resent list, so
            # the baselines of the entities still in it stay. An older watch
            # empties its cache whenever it sends the list (each loop start)
            # while keeping its cursor, and must get full attributes again.
            if lean:
                session.keep_baselines(new_entities)
            else:
                session.clear_baselines()
            session.ask_whole(
                {e for e in whole_entities or () if e in new_entities}, again=not lean
            )
        elif session.config_hash != config_hash:
            # Watch config changed, ask client to send the latest entity list.
            session.config_hash = config_hash
            sessions_changed = sessions_changed or bool(session.entities)
            session.entities.clear()
            session.entities_synced = False
            # The device sends both lists again; what it holds, it still does.
            session.whole = set()
            session.whole_due = set()
            session.clear_baselines()

        # The baselines must match the attribute cache the device holds, or
        # its next diffs merge into the wrong set. They go when the device
        # says it emptied its cache (`attrs_reset`), when it polls without
        # diffs (nothing then keeps them in step), and when it polls from a
        # cursor older than the last reply written with diffs: that reply
        # moved the baselines and never reached it.
        #
        # The two that mean a reply was lost or a cache was emptied also clear
        # the template values, which are marked as sent when a reply is built.
        # The next collect then renders each template and sends each value,
        # once. Not in ``clear_baselines``: that also runs for a poll without
        # diffs, every poll, and every template would answer every time.
        if attrs_reset or not attribute_diffs:
            session.clear_baselines()
            if attrs_reset:
                session.clear_template_values()
                session.held.clear()
                session.whole_due = set(session.whole)
        elif (
            session.diff_cursor is not None
            and since is not None
            and since != ""
        ):
            since_cursor, invalid_since = self._parse_since(
                since=since, default_cursor=self._cursor
            )
            if invalid_since or since_cursor < session.diff_cursor:
                session.clear_baselines()
                session.clear_template_values()

        # Store template subscriptions (sent alongside entities). A template
        # tile's text the device says it holds is kept (``template_have``).
        if templates is not None:
            session.replace_templates(
                {k: v for k, v in templates.items() if isinstance(k, str) and isinstance(v, str)},
                template_have,
            )

        if sessions_changed:
            self._fire_session_callbacks()
        self._fire_poll_callbacks(watch_id)

        def reply(
            events: list[dict[str, Any]],
            next_cursor: int,
            *,
            need_entities: bool = False,
            resync_required: bool = False,
            include_details: bool = False,
        ) -> dict[str, Any]:
            if attribute_diffs:
                session.diff_cursor = next_cursor
            return self._response_payload(
                events=events,
                next_cursor=next_cursor,
                need_entities=need_entities,
                resync_required=resync_required,
                include_details=include_details,
                battery_threshold=battery_threshold,
                summary_entities=summary_entities,
                include_summary=include_summary,
                custom_entity_ids=custom_entity_ids,
            )

        # A poll names the epoch its cursor came from, lean or not (a new
        # client's first poll is full, R5-066). A cursor from an earlier
        # coordinator (a restart or a reload) can be in range by chance and
        # still mean nothing here, so it is answered with a resync. A poll
        # with no epoch is not judged: apps before 3.2 never send one.
        if (
            epoch is not None
            and since is not None
            and since != ""
            and epoch != self._epoch
        ):
            return 410, reply(
                [],
                self._cursor,
                need_entities=not session.entities_synced,
                resync_required=True,
            )

        if not session.entities_synced:
            # The device is asked for its entity list. Its next poll carries
            # the list with whatever cursor this reply hands back, and the
            # device keeps any cursor at or above its own. Handing back the
            # current cursor to a device that sent an older one made it skip
            # every change in between, with no 410 to tell it so.
            #
            # So a device that sent a cursor is judged on it first. A stale or
            # unreadable cursor gets the same 410 any poll would, and the
            # device answers that with a full snapshot. A good one is echoed
            # back, so the next poll resumes from where the device really is:
            # changes are buffered with or without a session, so a watch back
            # after SESSION_TTL collects exactly what it missed. A brand-new
            # device (no cursor) has nothing to skip and keeps the current
            # cursor, as before.
            reply_cursor = self._cursor
            if since is not None and since != "":
                since_cursor, invalid_since = self._parse_since(
                    since=since, default_cursor=self._cursor
                )
                if invalid_since or self._is_stale_cursor(since_cursor):
                    return 410, reply(
                        [], self._cursor, need_entities=True, resync_required=True
                    )
                reply_cursor = since_cursor
            return 200, reply([], reply_cursor, need_entities=True)

        # When since is nil, the client is requesting a full state snapshot.
        # Fetch current state directly from HA's state machine (in-memory, instant).
        if since is None or since == "":
            # Capture the cursor before building the snapshot so in-flight
            # state changes are re-delivered as deltas instead of being skipped.
            snapshot_cursor = self._cursor
            snapshot_events = self._snapshot_current_state(
                session.entities, slim=slim, compact=compact,
                session=session if attribute_diffs else None, attribute_diffs=attribute_diffs,
                whole=session.whole,
            )
            session.whole_due.clear()
            session.held.clear()
            session.held.sent = dict.fromkeys(session.whole, snapshot_cursor)
            snapshot_events.extend(await self._snapshot_templates(session))
            return 200, reply(snapshot_events, snapshot_cursor)

        since_cursor, invalid_since = self._parse_since(
            since=since, default_cursor=self._cursor
        )
        if invalid_since or self._is_stale_cursor(since_cursor):
            return 410, reply([], self._cursor, resync_required=True)

        request_cursor = since_cursor

        async def collect(
            cursor: int, still_wanted: Callable[[], bool] | None = None
        ) -> tuple[list[dict[str, Any]], int]:
            return await self._collect(
                session, cursor, slim=slim, compact=compact,
                attribute_diffs=attribute_diffs, still_wanted=still_wanted,
            )

        def quiet_reply(cursor: int) -> tuple[int, dict[str, Any] | None]:
            """Answer a poll that found nothing for this watch.

            A 204 makes the watch keep the cursor it sent. When unrelated
            changes moved the cursor past it, send the new cursor in a small
            200 instead (no info summary), so a watch in a busy house never
            falls out of the ring buffer between polls.
            """
            if cursor <= request_cursor:
                return 204, None
            return 200, self._response_payload(
                events=[],
                next_cursor=cursor,
                need_entities=False,
                resync_required=False,
            )

        async def timed_out() -> tuple[int, dict[str, Any] | None]:
            """Last scan before a held poll gives up.

            A change can land in the same loop tick the wait timed out, and
            the cursor about to go back must not skip it.
            """
            events, cursor = await collect(since_cursor, owns)
            if not owns():
                return 204, None
            if events:
                return 200, reply(events, cursor)
            return quiet_reply(cursor)

        events, next_cursor = await collect(since_cursor, current if claims else None)
        if claims and not current():
            # A newer poll came in during the renders and sends these itself.
            return 204, None
        if events:
            return 200, reply(events, next_cursor, include_details=force_delta)

        # Force delta: skip long-poll wait, return immediately with detailed info_summary
        if force_delta:
            return 200, reply([], next_cursor, include_details=True)

        # Probe: timeout 0 means "answer now". Nothing for this watch past the
        # cursor, so the answer is an empty 204, or a small 200 carrying the
        # moved cursor (see quiet_reply): no summary work. Returned before the
        # waiter below is registered so a probe never wakes or supersedes a
        # long poll the same watch is holding. The watch sends one of these as
        # its first poll after a short background pause, purely to learn that
        # the server is reachable and the screen is current. Advertised as the
        # "instant_poll" capability; older clients never send timeout 0.
        #
        # A watch that is behind on its custom complications gets an empty
        # 200 instead of parking or probing: the wrapper stamps the current
        # token on it and the watch pulls. Once per token change (and once
        # more while its report still lags), so a pull that keeps failing
        # does not turn this into a tight loop. A watch config save (or a
        # change to the home's HTTP action library) since this watch's last
        # reply gets the same empty 200, once per change, since the wrapper
        # records what each reply carried.
        def behind() -> bool:
            return self._complications_behind(
                watch_id, applied_complications_token
            ) or self._config_behind(watch_id, held)

        if behind():
            return 200, reply([], next_cursor)
        # Not behind. Before probing or parking, make sure there is something
        # recorded for a later save to be compared against.
        self._note_config_baseline(watch_id)
        if timeout <= 0:
            return quiet_reply(next_cursor)
        since_cursor = next_cursor

        deadline = self.hass.loop.time() + timeout

        # Register per-waiter event and build watcher index. A newer poll for
        # the same watch supersedes any older one still parked (half-open
        # connection after a network handoff, proxied remote access): wake the
        # old waiter so it exits instead of holding a slot, and let THIS poll
        # own the entry. Ownership is re-checked after every wake and in the
        # finally block below, so the old poll's cleanup can never evict us.
        # An entry reload shut this coordinator down while the poll read its
        # body or rendered its templates. Parking here waited out the device's
        # whole timeout (up to 55 s) with nothing to wake it; ending now sends
        # the device to the new coordinator, whose epoch moves it on.
        if self._closed:
            return 204, None
        waiter_event = asyncio.Event()

        def owns() -> bool:
            return self._waiters.get(watch_id) is waiter_event and current()

        previous_waiter = self._waiters.get(watch_id)
        if previous_waiter is not None:
            previous_waiter.set()
        self._waiters[watch_id] = waiter_event
        self._rebuild_watcher_index(watch_id)
        # A change while the first collect's templates rendered woke nobody:
        # this poll was not waiting yet.
        if self._cursor > since_cursor:
            waiter_event.set()

        try:
            while True:
                remaining = deadline - self.hass.loop.time()
                if remaining <= 0:
                    return await timed_out()
                try:
                    await asyncio.wait_for(waiter_event.wait(), timeout=remaining)
                except TimeoutError:
                    return await timed_out()

                waiter_event.clear()
                # Superseded by a newer poll (or shutdown/force_resync)? Let
                # the newer poll deliver; this one just ends quietly.
                if not owns():
                    return 204, None

                # Let the rest of a burst land before collecting, inside the
                # poll's own window. Wakes during the pause are collected now.
                # Not for what the home shows on an iPad: somebody waits for it.
                pause = min(
                    0 if self._pad_show_due(watch_id) else WAKE_COALESCE_SECONDS,
                    deadline - self.hass.loop.time(),
                )
                if pause > 0:
                    await asyncio.sleep(pause)
                    if not owns():
                        return 204, None
                    waiter_event.clear()

                events, next_cursor = await collect(since_cursor, owns)
                if not owns():
                    # A newer poll came in during the renders.
                    return 204, None
                if events:
                    return 200, reply(events, next_cursor)
                # A render read other entities than before (a branch moved,
                # or a refusal dropped what it read): wake on the new ones.
                if session.template_deps_moved:
                    self._rebuild_watcher_index(watch_id)
                # Woken by a complication commit (or a panel nudge) or a
                # watch config save, an HTTP action library change or a home
                # map save rather than an entity: nothing to deliver but the
                # token and the revisions, which the wrapper stamps on this
                # empty reply.
                if behind():
                    return 200, reply([], next_cursor)
                # Nothing this watch has not seen (every change was a no-op
                # for it): back to waiting, inside the same window.
                since_cursor = next_cursor
        finally:
            # Keep the session in self._sessions across a client cancel; it
            # holds the attribute baselines and the entity list. SESSION_TTL
            # (5 min) handles truly abandoned sessions via _prune_sessions on
            # the next poll from any watch.
            #
            # Only remove OUR waiter. If a newer poll for this watch already
            # replaced it, popping unconditionally would blind that live poll:
            # _wake_watchers_for_entity would find no waiter and the new poll
            # would sleep until MAX_TIMEOUT_SECONDS with stale tiles.
            if self._waiters.get(watch_id) is waiter_event:
                del self._waiters[watch_id]

    @callback
    def _handle_state_changed(self, event: Event) -> None:
        """Track every state change in a bounded in-memory ring buffer.

        Buffered whether or not any watch has a session: a watch back after
        SESSION_TTL then collects only what changed, and the ring's size
        alone decides when a cursor is too old. The ring keeps HA's own
        State and builds a payload only when a poll reads it (see
        DeltaEvent), so an unwatched house costs a reference per change.
        """
        new_state: State | None = event.data.get("new_state")
        removed = False
        if new_state is None:
            # Removed from the state machine: deleted, or renamed to another
            # entity id (the new id arrives as a change of its own). Buffered
            # as a removal, so a watch showing it hears within its poll that
            # it is gone, rather than keeping a live looking tile.
            new_state = event.data.get("old_state")
            if new_state is None:
                return
            removed = True

        self._cursor += 1
        self._events.append(
            DeltaEvent(
                cursor=self._cursor,
                entity_id=new_state.entity_id,
                state=new_state,
                removed=removed,
                removed_at=dt_util.utcnow().timestamp() if removed else None,
            )
        )
        self._event_times.append(self.hass.loop.time())
        self._generation += 1
        self._wake_watchers_for_entity(new_state.entity_id)
        if self._live_watts is not None:
            self._live_watts.note_state(new_state.entity_id, None if removed else new_state)

    @staticmethod
    def _diff_attributes(
        full_attrs: dict[str, Any],
        previous: dict[str, Any] | None,
    ) -> dict[str, Any]:
        """Compute attribute diff between full_attrs and previously sent attrs.

        Returns a dict with only changed/new keys. If any keys were removed,
        includes "_removed": [list of removed keys].
        """
        if previous is None:
            return full_attrs
        diff: dict[str, Any] = {}
        for k, v in full_attrs.items():
            prev_v = previous.get(k, _ATTR_DIFF_SENTINEL)
            if prev_v is _ATTR_DIFF_SENTINEL or prev_v != v:
                diff[k] = v
        removed = [k for k in previous if k not in full_attrs]
        if removed:
            diff["_removed"] = removed
        return diff

    @staticmethod
    def _compact_event(event: dict[str, Any]) -> dict[str, Any]:
        """Flatten a nested event payload into compact format.

        Lifts attributes from new_state to top level and drops the
        redundant new_state wrapper.
        """
        ns = event.get("new_state")
        if ns is None:
            return event
        compact = {
            "entity_id": event["entity_id"],
            "state": event.get("state", ns.get("state")),
            "attributes": ns.get("attributes", {}),
            "context_id": event.get("context_id"),
            "last_updated": event.get("last_updated", ns.get("last_updated")),
            "last_changed": event.get("last_changed", ns.get("last_changed")),
        }
        if event.get("removed") is True:
            compact["removed"] = True
        return compact

    def _snapshot_current_state(
        self, entities: set[str], *,
        slim: bool = False, compact: bool = False,
        session: WatchSession | None = None, attribute_diffs: bool = False,
        whole: Collection[str] = (),
    ) -> list[dict[str, Any]]:
        """Build a full state snapshot from HA's state machine for the given entities.

        When attribute_diffs is True, populates session.last_sent_attrs (and
        last_sent_state) so subsequent delta events can compute diffs against
        this baseline, and marks every entry ``attrs_full``: it carries the
        whole attribute set.
        """
        snapshot: list[dict[str, Any]] = []
        for entity_id in entities:
            state = self.hass.states.get(entity_id)
            if state is None:
                continue
            to_payload = (
                self._state_to_payload
                if not slim
                else self._whole_state_to_payload
                if entity_id in whole
                else self._slim_state_to_payload
            )
            if compact:
                attrs = to_payload(state).get("attributes", {})
                entry = {
                    "entity_id": state.entity_id,
                    "state": state.state,
                    "attributes": attrs,
                    "context_id": (
                        state.context.id if state.context is not None else None
                    ),
                    "last_updated": state.last_updated.timestamp(),
                    "last_changed": state.last_changed.timestamp(),
                }
            else:
                entry = {
                    "entity_id": state.entity_id,
                    "state": state.state,
                    "new_state": to_payload(state),
                    "context_id": (
                        state.context.id if state.context is not None else None
                    ),
                    "last_updated": state.last_updated.timestamp(),
                    "last_changed": state.last_changed.timestamp(),
                }
            # Record baseline for attribute diffs on subsequent deltas
            if attribute_diffs and session is not None:
                if compact:
                    session.last_sent_attrs[entity_id] = dict(attrs)
                else:
                    ns_payload = entry.get("new_state", {})
                    session.last_sent_attrs[entity_id] = dict(ns_payload.get("attributes", {}))
                session.last_sent_state[entity_id] = state.state
                entry["attrs_full"] = True
            snapshot.append(entry)
        return snapshot

    def _bisect_cursor(self, since_cursor: int) -> int:
        """Return the deque index of the first event with cursor > since_cursor.

        Cursors are monotonically increasing. They were once not contiguous
        with the ring buffer (a change with no watch session consumed a
        cursor value without appending an event), and deriving the index
        arithmetically from the oldest event's cursor then overshot and
        yielded an empty slice: every later poll answered "nothing changed"
        and the watch kept stale tiles forever. Binary search is correct
        whether or not cursors are contiguous.

        Returns len(deque) if all events are at or before since_cursor.
        """
        events = self._events
        lo = 0
        hi = len(events)
        while lo < hi:
            mid = (lo + hi) // 2
            if events[mid].cursor > since_cursor:
                hi = mid
            else:
                lo = mid + 1
        return lo

    def _collect_events(
        self, since_cursor: int, entities: set[str], limit: int,
        *, slim: bool = False, compact: bool = False,
        session: WatchSession | None = None, attribute_diffs: bool = False,
        before: dict[str, tuple[Any, Any]] | None = None,
        whole: Collection[str] = (),
    ) -> tuple[list[dict[str, Any]], int]:
        """Collect filtered events after the provided cursor.

        ``before`` gets each diffed entity's baselines as they were before
        this scan moved them (``_ATTR_DIFF_SENTINEL`` for none), so the
        caller can put them back."""
        matched: list[dict[str, Any]] = []
        last_sent_cursor = since_cursor
        start = self._bisect_cursor(since_cursor)
        for i in range(start, len(self._events)):
            event = self._events[i]
            if event.entity_id not in entities:
                continue

            payload = self._event_payload(event)
            if slim and event.entity_id in whole:
                if event.whole is None:
                    event.whole = self._whole_event_payload(payload)
                payload = event.whole
            elif slim:
                payload = self._slim_event_payload(payload)
            if compact:
                payload = self._compact_event(payload)
            # Apply attribute-level diff if enabled. None: the watch already
            # holds this state and every attribute in it, so it is left out.
            if attribute_diffs and session is not None:
                if before is not None and event.entity_id not in before:
                    before.update(_baselines_of(session, (event.entity_id,)))
                payload = self._apply_attribute_diff(payload, session, compact)
                if payload is None:
                    continue
            matched.append(payload)
            last_sent_cursor = event.cursor
            if len(matched) >= limit:
                return matched, last_sent_cursor

        # The scan reached the newest change without filling the page, so
        # every change up to it has been checked. Move the cursor past the
        # unrelated ones too. Holding it at the last match let a busy house
        # push it out of the ring buffer, and the watch then paid a full
        # resync (410) for changes it never subscribed to.
        if self._events:
            return matched, max(since_cursor, self._events[-1].cursor)
        return matched, since_cursor

    def _apply_attribute_diff(
        self,
        payload: dict[str, Any],
        session: WatchSession,
        compact: bool,
    ) -> dict[str, Any] | None:
        """Replace full attributes with a diff against last-sent values.

        Updates session.last_sent_attrs and last_sent_state for the next diff.
        With no baseline for the entity the full set goes out, marked
        ``attrs_full`` so the watch replaces its cached attributes rather than
        merging into them. Returns None when the state word matches the last
        one sent and no attribute moved: the watch already holds all of it
        (only ``last_updated`` and the context moved, which it never shows).

        A removal always goes out whole, and clears the entity's baselines:
        its state word equals an ``unavailable`` already sent, and only the
        ``removed`` key tells the watch the entity is gone. With no baseline
        left, the entity's next change goes out too, so a watch stops showing
        an entity as removed when it comes back unavailable.
        """
        entity_id = payload.get("entity_id", "")
        if payload.get("removed") is True:
            session.last_sent_attrs.pop(entity_id, None)
            session.last_sent_state.pop(entity_id, None)
            return {**payload, "attrs_full": True}
        if compact:
            full_attrs = payload.get("attributes", {})
        else:
            ns = payload.get("new_state")
            if not isinstance(ns, dict):
                return payload
            full_attrs = ns.get("attributes", {})

        previous = session.last_sent_attrs.get(entity_id)
        diffed = self._diff_attributes(full_attrs, previous)
        session.last_sent_attrs[entity_id] = dict(full_attrs)
        state = payload.get("state")
        previous_state = session.last_sent_state.get(entity_id, _ATTR_DIFF_SENTINEL)
        session.last_sent_state[entity_id] = state
        if previous is not None and not diffed and previous_state == state:
            return None

        if compact:
            shaped = {**payload, "attributes": diffed}
        else:
            shaped = {
                **payload,
                "new_state": {**payload["new_state"], "attributes": diffed},
            }
        if previous is None:
            shaped["attrs_full"] = True
        return shaped

    def _is_stale_cursor(self, since_cursor: int) -> bool:
        """Return True if requested cursor is out of range.

        Covers two cases:
        - Cursor is older than the oldest retained event (buffer overflow).
        - Cursor is ahead of the current server cursor (HA restarted and
          the coordinator's cursor reset to 0 while the watch kept its old
          cursor from a previous instance).

        Every change is buffered, session or not, so the ring is the only
        record of what a cursor missed.
        """
        if since_cursor > self._cursor:
            return True
        if not self._events:
            return False
        oldest_cursor = self._events[0].cursor
        return since_cursor < (oldest_cursor - 1)

    @staticmethod
    def _parse_since(since: str | int | None, default_cursor: int) -> tuple[int, bool]:
        """Parse the client cursor."""
        if since is None or since == "":
            return default_cursor, False
        if isinstance(since, int):
            return max(since, 0), False
        try:
            cursor = int(since)
        except ValueError:
            return 0, True
        return max(cursor, 0), False

    @property
    def real_sessions(self) -> dict[str, WatchSession]:
        """Return sessions excluding diagnostic probes."""
        return {
            wid: s
            for wid, s in self._sessions.items()
            if not (wid.startswith("__") and wid.endswith("__"))
        }

    def _changed_entity_ids(self, since_cursor: int) -> set[str]:
        """Collect all entity_ids that changed after the given cursor."""
        changed: set[str] = set()
        start = self._bisect_cursor(since_cursor)
        for i in range(start, len(self._events)):
            changed.add(self._events[i].entity_id)
        return changed

    @staticmethod
    def _template_needs_render(
        deps: _TemplateDeps, changed_ids: set[str], changed_domains: set[str] | None = None,
    ) -> bool:
        """Check if a template's dependencies overlap with changed entities."""
        if deps.all_states:
            return True
        if deps.entities & changed_ids:
            return True
        if deps.domains:
            if changed_domains is None:
                changed_domains = {eid.split(".", 1)[0] for eid in changed_ids}
            if deps.domains & changed_domains:
                return True
        return False

    def _render_template_tracked(
        self, template_str: str, raw: bool = False,
    ) -> tuple[str | None, _TemplateDeps, bool]:
        """Render a template and return (value, dependencies). Runs in the
        guard's worker thread (`_async_render_session`).

        The value is None when the render raised, so the event can say so
        (`_template_event`): a tile's "Show only when" template shows the
        tile on an error, and an empty render is a different answer. The
        third is whether the render was plain text, the one kind whose words
        read the same here and in the app (``template_plain``).

        With ``raw`` (a designer tile's ``design_`` key) the render is kept
        as the text Jinja wrote (``parse_result=False``). Parsed, a JSON
        object came back as a dict, whose ``str`` is a Python repr the device
        cannot read. Every other key renders exactly as before.
        """
        tpl = Template(template_str, self.hass)
        tpl.hass = self.hass
        limited = template_guard.limit_output(tpl)
        info = (
            limited.async_render_to_info(parse_result=False)
            if raw
            else limited.async_render_to_info()
        )
        # The dependencies are read before the result: a render that raised
        # still recorded what it read, and keeping them is what makes the
        # template render again when one of those entities changes. Empty
        # deps would leave it showing "" until the next snapshot.
        deps = _TemplateDeps(
            entities=frozenset(info.entities or ()),
            domains=frozenset(info.domains or ()),
            all_states=bool(info.all_states),
        )
        # info.result is a method on RenderInfo, not the rendered value;
        # calling str() on it gave back the bound-method repr instead of
        # the actual template output. It raises the render's own error.
        try:
            rendered = info.result()
        except Exception:  # noqa: BLE001 (a template error is reported, not raised)
            _LOGGER.debug("Template render failed: %.120s", template_str, exc_info=True)
            return None, deps, False
        value = str(rendered).strip() if rendered is not None else ""
        return value, deps, isinstance(rendered, str)

    async def _async_outcomes(
        self, caller: str, sources: list[str], raw: list[bool] | None = None
    ) -> list[template_guard.Outcome]:
        """The guard's outcome for each source, each rendered as text when
        its ``raw`` is true (`_render_template_tracked`).

        Home Assistant in debug mode refuses ``async_render_to_info`` off the
        loop. There, as its own ``render_template`` command does, a timed
        render in a thread decides first and the loop renders what passed. Only
        a developer's box runs like that.
        """
        flags = raw if raw is not None else [False] * len(sources)
        jobs = [
            functools.partial(self._render_template_tracked, s, True)
            if as_text
            else functools.partial(self._render_template_tracked, s)
            for s, as_text in zip(sources, flags)
        ]
        if not getattr(getattr(self.hass, "config", None), "debug", False):
            return await template_guard.async_guarded_jobs(
                caller,
                jobs,
                size_of=lambda pair: template_guard.output_chars(pair[0]),
                keys=sources,
            )
        outcomes: list[template_guard.Outcome] = []
        for source, job in zip(sources, jobs):
            try:
                late = await Template(source, self.hass).async_render_will_timeout(
                    template_guard.RENDER_SECONDS
                )
            except Exception:  # noqa: BLE001 (the render below reports it)
                late = False
            if late:
                outcomes.append(
                    template_guard.Outcome(
                        template_guard.TIMEOUT, error=template_guard.TIME_LIMIT_TEXT
                    )
                )
                continue
            try:
                outcomes.append(template_guard.Outcome(template_guard.OK, value=job()))
            except Exception as err:  # noqa: BLE001 (each job answers for itself)
                outcomes.append(template_guard.Outcome(template_guard.ERROR, error=str(err)))
        return outcomes

    async def _async_render_session(
        self, session: WatchSession, due: dict[str, str]
    ) -> dict[str, tuple[str | None, _TemplateDeps | None]] | None:
        """Render ``due`` ({tile id: source}) for a session, off the loop.

        Answers {tile id: (value, deps)}, notes in ``template_plain`` which
        renders were plain text, leaving out a tile the guard refused
        for now, which says nothing about the template. A tile stopped by a
        limit has the value None and no deps, and its source is held back for
        ``_TEMPLATE_HOLD_BACK_SECONDS``, so one slow template does not spend a
        watch's time on every poll. None when a newer poll came in during the
        renders: it renders for itself, and writing these values would have it
        take them as already sent.
        """
        serial = session.poll_serial
        tiles = list(due)
        sources = [due[tile] for tile in tiles]
        raw = [tile.startswith(DESIGN_TEMPLATE_PREFIX) for tile in tiles]
        caller = session.template_caller or template_guard.caller_for(None, session.watch_id)
        outcomes = await self._async_outcomes(caller, sources, raw)
        if session.poll_serial != serial:
            return None
        rendered: dict[str, tuple[str | None, _TemplateDeps | None]] = {}
        now = self.hass.loop.time()
        for tile, source, outcome in zip(tiles, sources, outcomes):
            if outcome.refused:
                continue
            if outcome.ok:
                value, deps, plain = outcome.value
                if plain:
                    session.template_plain.add(tile)
                else:
                    session.template_plain.discard(tile)
                if outcome.seconds > _SLOW_RENDER_SECONDS:
                    _LOGGER.warning(
                        "Slow template render (%.0fms): %.120s",
                        outcome.seconds * 1000,
                        source,
                    )
                rendered[tile] = (value, deps)
            elif outcome.status == template_guard.ERROR:
                _LOGGER.debug("Template render failed: %s: %.120s", outcome.error, source)
                session.template_plain.discard(tile)
                rendered[tile] = (None, _TemplateDeps(frozenset(), frozenset(), False))
            else:
                session.template_plain.discard(tile)
                _LOGGER.warning("Template stopped: %s: %.120s", outcome.error, source)
                self._hold_back(session, source, now)
                rendered[tile] = (None, None)
        return rendered

    @staticmethod
    def _hold_back(session: WatchSession, source: str, now: float) -> None:
        held = session.template_held_back
        held[source] = now + _TEMPLATE_HOLD_BACK_SECONDS
        if len(held) > _TEMPLATE_HOLD_BACK_MAX:
            for kept_source in [s for s, until in held.items() if until <= now]:
                del held[kept_source]
        while len(held) > _TEMPLATE_HOLD_BACK_MAX:
            del held[next(iter(held))]

    @staticmethod
    def _is_held_back(session: WatchSession, source: str, now: float) -> bool:
        until = session.template_held_back.get(source)
        if until is None:
            return False
        if until <= now:
            del session.template_held_back[source]
            return False
        return True

    @staticmethod
    def _template_event(
        tile_id: str, value: str | None, now_ts: float, plain: bool = False
    ) -> dict[str, Any]:
        """Build a delta event dict for a template value.

        If the rendered value contains newlines, each line is sent as an
        equal entry in the ``lines`` attribute for uniform rendering. A
        render that raised (``value`` None) has no lines and ``error: true``,
        so the watch can tell it from a template that rendered empty. Older
        apps read only ``lines`` and see the empty value they always did.

        A template tile's (``tile_`` key) plain text render also goes whole
        as ``text``, blank lines kept, so the tile draws it as its own ask
        would have (capability ``template_tile_text``). Not for a render that
        was not text (``plain``), nor one over ``TILE_TEXT_MAX_CHARS``.

        A designer tile's (``design_`` key) render always goes whole as
        ``text``, since it is the JSON of the design's values and only the
        whole of it reads. Its ``lines`` is empty, so the JSON is not sent
        twice; the key stays, as the app reads a template answer only from
        an event that has it. One over ``DESIGN_TEXT_MAX_CHARS`` cannot go,
        and is sent as an error.
        """
        design = tile_id.startswith(DESIGN_TEMPLATE_PREFIX)
        if design and value is not None and len(value) > DESIGN_TEXT_MAX_CHARS:
            _LOGGER.debug(
                "Designer tile render %s is %d characters, over %d; sent as an error",
                tile_id,
                len(value),
                DESIGN_TEXT_MAX_CHARS,
            )
            value = None
        lines = [l for l in value.split("\n") if l] if value and not design else []
        entity_id = f"template.{tile_id}"
        event: dict[str, Any] = {
            "entity_id": entity_id,
            "lines": lines,
            "last_updated": now_ts,
        }
        if value is None:
            event["error"] = True
        elif design:
            event["text"] = value
        elif (
            plain
            and tile_id.startswith(TILE_TEMPLATE_PREFIX)
            and len(value) <= TILE_TEXT_MAX_CHARS
        ):
            event["text"] = value
        return event

    async def _evaluate_templates(
        self, session: WatchSession, changed_ids: set[str] | None = None,
    ) -> list[dict[str, Any]]:
        """Render subscribed templates and return events for changed values.

        When *changed_ids* is provided, only templates whose tracked
        dependencies overlap with the changed entities are re-rendered.
        Templates without cached deps (first render) are always rendered.
        """
        if not session.templates:
            return []

        # Pre-compute changed domains once for all templates
        changed_domains: set[str] | None = None
        if changed_ids:
            changed_domains = {eid.split(".", 1)[0] for eid in changed_ids}

        changed: list[dict[str, Any]] = []
        now_ts = dt_util.utcnow().timestamp()
        loop_now = self.hass.loop.time()
        due: dict[str, str] = {}
        wake_at: float | None = None
        for tile_id, template_str in session.templates.items():
            # Skip render if deps are cached and no relevant entity changed
            cached_deps = session.template_deps.get(tile_id)
            if cached_deps is not None and changed_ids is not None:
                if tile_id not in session.template_dirty and not self._template_needs_render(
                    cached_deps, changed_ids, changed_domains
                ):
                    continue
                # A template over a domain or every state renders at most
                # once per its interval. The change is kept, and the held
                # poll is woken when the interval is up.
                interval = self._render_interval(cached_deps)
                last = session.template_last_render.get(tile_id)
                if interval > 0 and last is not None and loop_now - last < interval:
                    session.template_dirty.add(tile_id)
                    due_at = last + interval
                    wake_at = due_at if wake_at is None else min(wake_at, due_at)
                    continue
            if self._is_held_back(session, template_str, loop_now):
                # A poll that sent its templates again cleared the value. It
                # still hears that this one has none.
                if tile_id not in session.template_values:
                    session.template_values[tile_id] = None
                    changed.append(self._template_event(tile_id, None, now_ts))
                continue
            due[tile_id] = template_str
        if wake_at is not None:
            self._schedule_template_wake(session, wake_at)
        if not due:
            return changed

        rendered = await self._async_render_session(session, due)
        if rendered is None:
            return []

        refused = False
        for tile_id in due:
            session.template_dirty.discard(tile_id)
            if tile_id not in rendered:
                # Refused for now: what it read is unknown, so it is due again.
                if session.template_deps.pop(tile_id, None) is not None:
                    session.template_deps_moved = True
                refused = True
                continue
            session.template_last_render[tile_id] = loop_now
            value, deps = rendered[tile_id]
            if deps is None:
                if session.template_deps.pop(tile_id, None) is not None:
                    session.template_deps_moved = True
            else:
                if session.template_deps.get(tile_id) != deps:
                    session.template_deps_moved = True
                session.template_deps[tile_id] = deps
            if tile_id not in session.template_values or session.template_values[tile_id] != value:
                session.template_values[tile_id] = value
                changed.append(
                    self._template_event(tile_id, value, now_ts, tile_id in session.template_plain)
                )
        if refused:
            # No dependency wakes the held poll for these now.
            self._schedule_template_wake(session, loop_now + REFUSED_RENDER_RETRY_SECONDS)

        return changed

    @staticmethod
    def _render_interval(deps: _TemplateDeps) -> float:
        """The least time between two renders of a template reading ``deps``:
        none for named entities only."""
        if deps.all_states:
            return ALL_STATES_RENDER_INTERVAL_SECONDS
        if deps.domains:
            return DOMAIN_RENDER_INTERVAL_SECONDS
        return 0.0

    def _schedule_template_wake(self, session: WatchSession, when: float) -> None:
        """Wake ``session``'s held poll at loop time ``when``, unless a wake
        at or before it is already set. One handle per session."""
        handle = session.template_wake
        if handle is not None and not handle.cancelled() and handle.when() <= when:
            return
        if handle is not None:
            handle.cancel()
        # The running loop, which is Home Assistant's; its clock is the one
        # ``hass.loop.time()`` reads.
        session.template_wake = asyncio.get_running_loop().call_at(
            when, self._template_wake_fired, session.watch_id, when
        )

    @callback
    def _template_wake_fired(self, watch_id: str, when: float) -> None:
        """A held back template is due: wake the device's held poll, whose
        collect renders it. With no poll held, the next poll does. The
        session's handle is cleared only when it is the one that fired, so a
        session that has a newer handle keeps it."""
        session = self._sessions.get(watch_id)
        if session is not None and session.template_wake is not None and session.template_wake.when() == when:
            session.template_wake = None
        waiter = self._waiters.get(watch_id)
        if waiter is not None:
            waiter.set()

    async def _snapshot_templates(
        self, session: WatchSession
    ) -> list[dict[str, Any]]:
        """Render all subscribed templates for a full snapshot response."""
        if not session.templates:
            return []

        loop_now = self.hass.loop.time()
        due = {
            tile_id: template_str
            for tile_id, template_str in session.templates.items()
            if not self._is_held_back(session, template_str, loop_now)
        }
        rendered = await self._async_render_session(session, due) if due else {}
        if rendered is None:
            return []

        results: list[dict[str, Any]] = []
        now_ts = dt_util.utcnow().timestamp()
        for tile_id in session.templates:
            # A snapshot answers for every template. One with no render to
            # show reads as an error, and stays due without deps.
            value, deps = rendered.get(tile_id, (None, None))
            if deps is None:
                session.template_deps.pop(tile_id, None)
            else:
                session.template_deps[tile_id] = deps
                session.template_last_render[tile_id] = loop_now
            session.template_dirty.discard(tile_id)
            session.template_values[tile_id] = value
            results.append(
                self._template_event(tile_id, value, now_ts, tile_id in session.template_plain)
            )

        return results

    def _prune_sessions(self) -> None:
        """Drop idle watch sessions, and the per-watch bookkeeping beside them.

        ``_sessions`` was the only thing pruned here, so ``_token_notified``
        and ``_last_poll_at`` grew for the lifetime of the process, one entry
        per watch id ever seen. Real households have a handful; a dev box
        running the HTTP suite provisions a throwaway id on every run.
        """
        cutoff = dt_util.utcnow() - SESSION_TTL
        forgotten = dt_util.utcnow() - WHOLE_HELD_TTL
        for watch_id in [one for one, held in self._whole_held.items() if held.last_seen < forgotten]:
            del self._whole_held[watch_id]
        expired = [
            watch_id
            for watch_id, session in self._sessions.items()
            if session.last_seen < cutoff
        ]
        stale_poll = self.hass.loop.time() - SESSION_TTL.total_seconds()
        for watch_id in expired:
            dropped = self._sessions.pop(watch_id, None)
            if dropped is not None and dropped.template_wake is not None:
                dropped.template_wake.cancel()
            # Forgetting this only costs the watch one extra "you are behind"
            # reply, which is what a watch back after five idle minutes wants.
            self._token_notified.pop(watch_id, None)
            self._token_repeated.pop(watch_id, None)
            self._token_notified_at.pop(watch_id, None)
            self._just_paired.discard(watch_id)
            # The same for the watch config revisions: the next reply with a
            # body carries them again and records them afresh.
            self._watch_config_sent.pop(watch_id, None)
            self._http_actions_sent.pop(watch_id, None)
            self._home_map_sent.pop(watch_id, None)
            self._timers_sent.pop(watch_id, None)
            self._favorites_sent.pop(watch_id, None)
            self._family_book_sent.pop(watch_id, None)
            self._alerts_sent.pop(watch_id, None)
            if self._live_watts is not None:
                self._live_watts.forget(watch_id)
            self._client_certificate_sent.pop(watch_id, None)
            self._addresses_sent.pop(watch_id, None)
            self._move_wait_sent.pop(watch_id, None)
            self._held_repeated.pop(watch_id, None)
            # `handle_poll` stamps `_last_poll_at` before this runs, so a watch
            # polling again after a long idle arrives with a fresh stamp and a
            # session that is about to expire. Drop the stamp only when it is
            # itself stale, or that watch would read as never having polled.
            last = self._last_poll_at.get(watch_id)
            if last is None or last <= stale_poll:
                self._last_poll_at.pop(watch_id, None)
            waiter = self._waiters.pop(watch_id, None)
            if waiter is not None:
                waiter.set()  # parked poll re-checks ownership and exits
            self._remove_watcher_index(watch_id)
        # No logbook entry: a watch's session lapses every time it is put
        # down for SESSION_TTL, so "disconnected" filled the logbook with
        # one line per wrist cycle.
        if expired:
            self._fire_session_callbacks()

    def _response_payload(
        self,
        events: list[dict[str, Any]],
        next_cursor: int,
        need_entities: bool,
        resync_required: bool,
        include_details: bool = False,
        include_summary: bool = False,
        battery_threshold: int = 20,
        summary_entities: dict[str, list[str]] | None = None,
        custom_entity_ids: list[str] | None = None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "events": events,
            "next_cursor": next_cursor,
            "need_entities": need_entities,
            "resync_required": resync_required,
            "capabilities": self._sorted_capabilities,
        }
        if include_summary or include_details:
            payload["info_summary"] = self._compute_info_summary(
                include_details=include_details,
                battery_threshold=battery_threshold,
                summary_entities=summary_entities,
                custom_entity_ids=custom_entity_ids,
            )
        return payload

    def _compute_info_summary(self, *, include_details: bool = False, battery_threshold: int = 20, summary_entities: dict[str, list[str]] | None = None, custom_entity_ids: list[str] | None = None, fetch_domains: dict[str, list[str] | None] | None = None) -> dict[str, Any]:
        """Compute domain summaries from HA state machine (in-memory, instant).

        When summary_entities is provided, filter each domain to only the requested
        entity IDs and recompute counts from the filtered set. Entity details are
        always included for filtered domains (the caller asked for specific entities).

        When fetch_domains is provided, return all entities for each requested domain
        (optionally filtered by device_class list) in a ``domain_entities`` dict.
        """
        summary: dict[str, Any] = {}
        light_filter = (summary_entities or {}).get("light")
        person_filter = (summary_entities or {}).get("person")
        sensor_filter = (summary_entities or {}).get("sensor")
        binary_filter = (summary_entities or {}).get("binary_sensor")

        # Lights
        light_states = [
            s for s in self.hass.states.async_all("light")
            if s.entity_id.startswith("light.")
        ]
        if light_filter:
            light_filter_set = set(light_filter)
            light_states = [s for s in light_states if s.entity_id in light_filter_set]
        light_on = sum(1 for s in light_states if s.state == "on")
        light_data: dict[str, Any] = {"on": light_on, "total": len(light_states)}
        if include_details or light_filter:
            light_data["entities"] = [
                {
                    "entity_id": s.entity_id,
                    "state": s.state,
                    "name": s.attributes.get("friendly_name", s.entity_id),
                    "brightness": s.attributes.get("brightness"),
                }
                for s in light_states
            ]
        summary["light"] = light_data

        # Persons
        person_states = [
            s for s in self.hass.states.async_all("person")
            if s.entity_id.startswith("person.")
        ]
        if person_filter:
            person_filter_set = set(person_filter)
            person_states = [s for s in person_states if s.entity_id in person_filter_set]
        person_home = sum(1 for s in person_states if s.state == "home")
        person_data: dict[str, Any] = {"home": person_home, "total": len(person_states)}
        if include_details or person_filter:
            person_data["entities"] = [
                {
                    "entity_id": s.entity_id,
                    "state": s.state,
                    "name": s.attributes.get("friendly_name", s.entity_id),
                }
                for s in person_states
            ]
        summary["person"] = person_data

        # Sensors (temperature/humidity)
        sensor_states = [
            s for s in self.hass.states.async_all("sensor")
            if s.entity_id.startswith("sensor.")
            and s.attributes.get("device_class") in ("temperature", "humidity")
        ]
        if sensor_filter:
            sensor_filter_set = set(sensor_filter)
            sensor_states = [s for s in sensor_states if s.entity_id in sensor_filter_set]
        sensor_data: dict[str, Any] = {"total": len(sensor_states)}
        if include_details or sensor_filter:
            sensor_data["entities"] = [
                {
                    "entity_id": s.entity_id,
                    "state": s.state,
                    "name": s.attributes.get("friendly_name", s.entity_id),
                    "unit": s.attributes.get("unit_of_measurement"),
                }
                for s in sensor_states
            ]
        summary["sensor"] = sensor_data

        # Binary sensors (door/window/opening)
        binary_states = [
            s for s in self.hass.states.async_all("binary_sensor")
            if s.entity_id.startswith("binary_sensor.")
            and s.attributes.get("device_class") in ("door", "window", "opening", "garage_door")
        ]
        if binary_filter:
            binary_filter_set = set(binary_filter)
            binary_states = [s for s in binary_states if s.entity_id in binary_filter_set]
        binary_open = sum(1 for s in binary_states if s.state == "on")
        binary_data: dict[str, Any] = {"open": binary_open, "total": len(binary_states)}
        if include_details or binary_filter:
            binary_data["entities"] = [
                {
                    "entity_id": s.entity_id,
                    "state": s.state,
                    "name": s.attributes.get("friendly_name", s.entity_id),
                    "device_class": s.attributes.get("device_class"),
                }
                for s in binary_states
            ]
        summary["binary_sensor"] = binary_data

        # Battery sensors (device_class=battery, state is numeric percentage)
        LOW_BATTERY_THRESHOLD = battery_threshold
        battery_states = [
            s for s in self.hass.states.async_all("sensor")
            if s.entity_id.startswith("sensor.")
            and s.attributes.get("device_class") == "battery"
        ]
        # Parse numeric state values, skip unavailable/unknown
        battery_levels: list[tuple[Any, float]] = []
        for s in battery_states:
            try:
                level = float(s.state)
                battery_levels.append((s, level))
            except (ValueError, TypeError):
                continue
        low_count = sum(1 for _, lvl in battery_levels if lvl < LOW_BATTERY_THRESHOLD)
        battery_data: dict[str, Any] = {"low": low_count, "total": len(battery_levels)}
        if include_details:
            # Send all battery entities (watch filters by user-selected entity IDs)
            # Sort by level ascending (most critical first)
            battery_levels.sort(key=lambda x: x[1])
            battery_data["entities"] = [
                {
                    "entity_id": s.entity_id,
                    "name": s.attributes.get("friendly_name", s.entity_id),
                    "level": int(lvl),
                }
                for s, lvl in battery_levels
            ]
        summary["battery"] = battery_data

        # Custom entities: arbitrary entity IDs from any domain (e.g. status page rows)
        if custom_entity_ids:
            custom = []
            for eid in custom_entity_ids:
                state = self.hass.states.get(eid)
                if state is None:
                    continue
                entry: dict[str, Any] = {
                    "entity_id": state.entity_id,
                    "state": state.state,
                    "name": state.attributes.get("friendly_name", state.entity_id),
                }
                unit = state.attributes.get("unit_of_measurement")
                if unit:
                    entry["unit"] = unit
                dc = state.attributes.get("device_class")
                if dc:
                    entry["device_class"] = dc
                if eid.startswith("light."):
                    brightness = state.attributes.get("brightness")
                    if brightness is not None:
                        entry["brightness"] = brightness
                custom.append(entry)
            summary["custom_entities"] = custom

        # Domain entities: return all entities for requested domains, optionally
        # filtered by device_class.  Used by status page peek on the watch.
        if fetch_domains:
            domain_entities: dict[str, list[dict[str, Any]]] = {}
            for domain, dc_filter in fetch_domains.items():
                states = [
                    s for s in self.hass.states.async_all(domain)
                    if s.entity_id.startswith(f"{domain}.")
                ]
                if dc_filter:
                    dc_set = set(dc_filter)
                    states = [s for s in states if s.attributes.get("device_class") in dc_set]
                entities: list[dict[str, Any]] = []
                for s in states:
                    entry: dict[str, Any] = {
                        "entity_id": s.entity_id,
                        "state": s.state,
                        "name": s.attributes.get("friendly_name", s.entity_id),
                    }
                    dc = s.attributes.get("device_class")
                    if dc:
                        entry["device_class"] = dc
                    unit = s.attributes.get("unit_of_measurement")
                    if unit:
                        entry["unit"] = unit
                    entities.append(entry)
                domain_entities[domain] = entities
            summary["domain_entities"] = domain_entities

        return summary

    def _event_payload(self, event: DeltaEvent) -> dict[str, Any]:
        """Build a buffered change's payload once, on first use.

        Every later step (slim, compact, attribute diff) returns a new dict
        rather than editing this one, so one copy serves every watch.
        """
        if event.payload is None and event.removed:
            event.payload = self._removed_payload(event)
        if event.payload is None:
            event.payload = self._payload_of(event.state)
        return event.payload

    def _payload_of(self, state: State) -> dict[str, Any]:
        """A state as a change of it is sent, with every attribute."""
        return {
            "entity_id": state.entity_id,
            "state": state.state,
            "new_state": self._state_to_payload(state),
            "context_id": state.context.id if state.context is not None else None,
            "last_updated": state.last_updated.timestamp(),
            "last_changed": state.last_changed.timestamp(),
        }

    def _removed_payload(self, event: DeltaEvent) -> dict[str, Any]:
        """The change for an entity that left the state machine.

        Shaped like any other change, so every watch reads it: the state is
        ``unavailable`` (HA's own word for an entity that cannot be used),
        with the attributes it last had, so its name still shows. A watch
        that knows the field also reads ``removed: true``: the entity is
        gone from Home Assistant rather than offline, and a tap on it can
        only fail. If the entity comes back (renamed back, or added again)
        its next change is an ordinary one, without ``removed``.
        """
        state = event.state
        at = event.removed_at if event.removed_at is not None else state.last_updated.timestamp()
        return {
            "entity_id": state.entity_id,
            "state": REMOVED_ENTITY_STATE,
            "removed": True,
            "new_state": {
                "entity_id": state.entity_id,
                "state": REMOVED_ENTITY_STATE,
                "attributes": self._json_safe(state.attributes),
                "last_updated": at,
                "last_changed": at,
            },
            "context_id": None,
            "last_updated": at,
            "last_changed": at,
        }

    def _state_to_payload(self, state: State) -> dict[str, Any]:
        """Return HA state payload shape expected by the watch client."""
        return {
            "entity_id": state.entity_id,
            "state": state.state,
            "attributes": self._json_safe(state.attributes),
            "last_updated": state.last_updated.timestamp(),
            "last_changed": state.last_changed.timestamp(),
        }

    def _slim_state_to_payload(self, state: State) -> dict[str, Any]:
        """Return a state payload with attributes filtered to domain whitelist."""
        domain = state.entity_id.split(".", 1)[0] if "." in state.entity_id else ""
        allowed = _SLIM_ATTRIBUTES.get(domain)
        if allowed is not None:
            attrs = {k: v for k, v in state.attributes.items() if k in allowed}
        else:
            attrs = state.attributes
        return {
            "entity_id": state.entity_id,
            "state": state.state,
            "attributes": self._json_safe(attrs),
            "last_updated": state.last_updated.timestamp(),
            "last_changed": state.last_changed.timestamp(),
        }

    def _whole_state_to_payload(self, state: State) -> dict[str, Any]:
        """A state's payload for a session that wants the entity whole."""
        return self._whole_event_payload(self._payload_of(state))["new_state"]

    def _whole_event_payload(self, payload: dict[str, Any]) -> dict[str, Any]:
        """An event's payload for a session that wants the entity whole. A new
        dict: the one it is made of serves the slim sessions too."""
        new_state = payload["new_state"]
        domain = payload["entity_id"].split(".", 1)[0]
        attributes = _whole_attributes(domain, new_state["attributes"])
        return {**payload, "new_state": {**new_state, "attributes": attributes}}

    def _slim_event_payload(self, payload: dict[str, Any]) -> dict[str, Any]:
        """Post-filter an event payload's new_state attributes for slim mode."""
        new_state = payload.get("new_state")
        if not isinstance(new_state, dict):
            return payload
        attrs = new_state.get("attributes")
        if not isinstance(attrs, dict):
            return payload
        entity_id = new_state.get("entity_id", payload.get("entity_id", ""))
        domain = entity_id.split(".", 1)[0] if "." in entity_id else ""
        allowed = _SLIM_ATTRIBUTES.get(domain)
        if allowed is None:
            return payload
        trimmed = {k: v for k, v in attrs.items() if k in allowed}
        return {
            **payload,
            "new_state": {**new_state, "attributes": trimmed},
        }

    def _json_safe(self, value: Any) -> Any:
        """Best-effort conversion for attribute values into JSON-safe types."""
        if value is None or isinstance(value, (bool, int, float, str)):
            return value

        if isinstance(value, dict):
            return {str(key): self._json_safe(item) for key, item in value.items()}

        if isinstance(value, (list, tuple, set)):
            return [self._json_safe(item) for item in value]

        if isinstance(value, datetime):
            return value.timestamp()

        if isinstance(value, timedelta):
            return value.total_seconds()

        enum_value = getattr(value, "value", None)
        if enum_value is not None and not callable(enum_value):
            return self._json_safe(enum_value)

        return str(value)


def _get_mass_client(hass: HomeAssistant):
    """Find the Music Assistant client from its config entry, if available."""
    for domain in ("mass", "music_assistant"):
        for entry in hass.config_entries.async_entries(domain):
            rd = getattr(entry, "runtime_data", None)
            if rd is None:
                continue
            # Try both attribute paths: rd.mass (older) and rd directly (newer)
            client = getattr(rd, "mass", None)
            if client is not None:
                return client
            # Newer versions may store client differently
            if hasattr(rd, "client"):
                return rd.client
    return None


