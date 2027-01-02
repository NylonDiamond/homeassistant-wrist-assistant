"""What a Kids or Guest device may ask of Home Assistant.

The rules of the app's own lock (app repo ``Shared/Pad/PadLockGate.swift``), kept
here too, so an older app, a widget, a complication, Siri and a notification's
button open nothing either (app repo ``docs/night_plan_2027-01.md``, section 1).
Closing and locking always pass, and so does what the app does by itself.

Every signed op is in exactly one list. One that is in none is refused, and
``tests/test_who_gate.py`` fails for it, so each new op is a choice somebody
made. What a script or a scene does is read by ``pad_doors.py``.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable, Mapping
from typing import Any

# Changes how the home, its pages or its settings are. Refused on every Kids and
# Guest device, also where the doors may open.
CHANGES = frozenset({
    "chores_edit", "medicines_edit", "baby_edit", "room_set", "house_rules_set", "comfort_doors_set", "doorbell_set",
    "event_add", "event_change", "event_remove", "home_map_page_add", "page_version_restore", "ready_page_add",
    "light_favorite_save", "light_favorite_rename", "light_favorite_delete", "looks_save", "looks_delete",
    "room_remember", "room_forget", "home_check_install", "home_check_skip", "home_check_hide", "home_check_backup",
    "home_check_restart", "who_set", "who_pin_set", "photo_scene_put", "photo_scene_picture_put", "photo_scene_remove",
    "photo_scene_place", "photo_lamps",
    "arrival_set", "home_map_put", "page_copy", "page_create", "page_edit", "page_image_replace", "page_remove", "pages_arrange",
    # Of app 3.0.
    "set_snapshot_crop", "set_stream_entity", "set_snapshot_concurrency",
})

# Looked at one by one in :func:`may_open`.
DOORS = frozenset({
    "service", "live_action", "timed_action_start", "timed_action_change", "http_action_run", "fire_event", "vacuum_clean",
    "camera_act", "house_lock_up", "put_back_do", "room_put_back", "remote_command", "light_favorite_apply",
})

# Settings that an app saves, and a new watch's pairing: looked at in ``who.py``,
# which knows what is there already.
LOOKED_AT = frozenset({"watch_config_put", "pair_confirm"})

_READS = frozenset({
    "activity_get", "addresses_get", "alert_choices", "alert_list", "areas_get", "arrival_get", "automation_runs", "baby_get",
    "bundle", "calendar_list", "camera_batch", "camera_clip", "camera_devices", "camera_parts", "camera_talk_list",
    "chores_get", "client_certificate_get", "comfort_doors_get", "comfort_get", "complications_move_status",
    "config_entries_list", "device_get", "doorbell_get", "doorbell_list", "energy_get", "entity_image", "entity_index",
    "entity_picture", "events_get", "frame_folders", "frame_list", "frame_picture", "get_snapshot_concurrency",
    "get_snapshot_crop", "get_stream_entity", "history", "home_check_get", "home_map_get", "house_get", "http_actions_get",
    "info", "list", "live_list", "looks_list", "mass_players", "mass_queue", "media_favorite_choices", "media_pick_picture",
    "media_picks", "media_started", "medicines_get", "music_here", "my_devices_get", "notification_snapshot",
    "notifications_status", "pad_doors_get", "page_get", "page_image_edit_get", "page_image_get", "page_image_list",
    "page_tiles_make", "page_version", "page_versions", "pages_list", "pair_lookup", "person_picture", "phone_pages_offer",
    "photo_scene_get", "photo_scene_list", "photo_scene_picture", "power_get", "prices_get", "put_back_get",
    "ready_page_choices", "reported_get", "rewind_get", "room_clues", "room_get", "room_remembered", "routine_get",
    "script_fields_get", "services_list", "snapshot", "snapshot_crops_status", "snapshots_open", "state", "states_batch",
    "statistics", "template", "tile_mark_get", "tile_marks_get", "usual_day_get", "usual_get", "vacuum_get", "vacuum_map",
    "verify_identity", "wall_get", "watch_config_get", "watch_secret_status", "watch_voices_get", "webhook_provision",
    "webrtc_cameras", "who_get",
})
# What people do. A routine, Leaving and their undo hold no step that opens a door.
_DEEDS = frozenset({
    "alert_cancel", "alert_subscribe", "announce", "audio_upload", "baby_add", "baby_change", "baby_remove", "camera_say",
    "chore_check", "chore_done", "comfort_pause", "comfort_resume", "doorbell_say", "doorbell_test", "house_hush",
    "house_leave", "house_undo", "mass_play_queue_item", "media_pick_start", "medicine_take",
    "music_bring", "phone_ring", "reward_take", "reward_undo", "routine_run", "routine_undo",
    "stream_close", "stream_open", "stream_update", "tile_mark_set", "vacuum_part_reset", "webrtc_candidates",
    "webrtc_close", "webrtc_keepalive", "webrtc_offer", "who_unlock",
})
# The app does these by itself.
_UPKEEP = frozenset({
    "addresses_set", "arrival_here", "client_certificate_delete", "client_certificate_put", "complications_create",
    "complications_restore", "complications_sync", "http_actions_hand_over", "live_set", "live_token_put", "move_finished",
    "notifications_register", "pad_report", "pad_shown", "page_image_put", "phone_pages_link_watch", "pro_open_on_phone",
    "rekey", "send_test_notification", "starter_page_make", "update_metadata", "watch_logs_put", "watch_voices_put",
})
HARMLESS = _READS | _DEEDS | _UPKEEP

# What makes a home safer.
_SHUTS = frozenset({
    "lock.lock", "cover.close_cover", "cover.close_cover_tilt", "valve.close_valve", "siren.turn_off",
    "vacuum.return_to_base", "vacuum.stop", "vacuum.pause", "lawn_mower.dock", "lawn_mower.pause",
})
# Services that touch only what is theirs. One that is not here may do anything.
PLAIN = frozenset({
    "light", "fan", "climate", "humidifier", "water_heater", "media_player", "remote", "input_number", "number",
    "input_select", "select", "input_text", "text", "input_datetime", "date", "time", "datetime", "counter", "timer",
    "schedule", "todo", "shopping_list", "tts", "notify", "persistent_notification", "music_assistant", "sonos", "image",
    "weather",
})
# Of those, what an automation may wait for: a list set to "Arrived" that opens the gate.
_HELPERS = frozenset({
    "input_number", "number", "input_select", "select", "input_text", "text", "input_datetime", "date", "time", "datetime",
    "counter", "timer",
})
# The few services of Home Assistant itself that move things. The rest restart it,
# load it again or change what a group or a scene is.
_MOVES = {
    "homeassistant": frozenset({"turn_on", "turn_off", "toggle", "update_entity"}), "group": frozenset(), "scene": frozenset({"turn_on"}),
}
# Judged here by what they are for, not by their words (``unattended.py``).
JUDGED = PLAIN - {"remote", "number", "select", "input_select"} | {
    "lock", "alarm_control_panel", "valve", "siren", "cover", "homeassistant", "group", "scene", "script", "automation", "button",
    "input_button", "switch", "input_boolean", "vacuum", "lawn_mower",
}
# An Alexa does what these say, like "open the garage".
_SPOKEN = frozenset({"custom", "routine", "skill"})
_TO_ZERO = {
    "cover.set_cover_position": "position", "cover.set_cover_tilt_position": "tilt_position", "valve.set_valve_position": "position",
}
_ASK_BY_KIND = frozenset({"siren", "vacuum", "lawn_mower", "update"})
_ENTITY_ID = re.compile(r"[a-z0-9_]+\.[a-z0-9_]+")


class Gate:
    """One locked device: what opens a door in its home, what the tiles of its
    pages ask about first, what a running timer does at its end, what is in a
    room, and whether a word says door."""

    def __init__(
        self,
        opens: Callable[[str], bool],
        asked: Callable[[], Mapping[str, bool]] = dict,
        timer_end: Callable[[str], str | None] = lambda _: None,
        things: Callable[[Mapping[str, Any]], Iterable[str] | None] = lambda _: None,
        sounds: Callable[[str], bool] = lambda _: True,
        by_kind: frozenset[str] = _ASK_BY_KIND,
    ) -> None:
        self._opens = opens
        self._read_asked = asked
        self._asked: Mapping[str, bool] | None = None
        self.timer_end = timer_end
        self.things = things
        self.sounds = sounds
        self._by_kind = by_kind

    def asks(self, entity_id: str) -> bool:
        if self._asked is None:
            self._asked = self._read_asked()
        return self._asked.get(entity_id, _domain(entity_id) in self._by_kind)

    def is_door(self, entity_id: str) -> bool:
        return self.asks(entity_id) or self._opens(entity_id)


def may_open(op: str, body: Mapping[str, Any], gate: Gate) -> bool:
    """Whether a call may open a door, end the alarm or run what a tile asks about."""
    if op in HARMLESS:
        return False
    raw = body.get("entity_id")
    entity_id = raw.lower() if isinstance(raw, str) else ""
    if op == "service":
        return _service_opens(body, gate)
    if op == "live_action":
        action = body.get("action")
        if action in ("close", "dock", "stop", "pause", "dismiss", "done"):
            return False
        if action == "resume":
            # An automation may wait for the end of a helper timer.
            return "." not in entity_id or gate.is_door(entity_id)
        if action in ("end", "plus15"):
            return _changes_timer(entity_id, "now" if action == "end" else None, gate)
        # A light of the card of coming home.
        thing = body.get("thing")
        return not (action in ("turn_on", "turn_off") and isinstance(thing, str) and not gate.is_door(thing))
    if op == "timed_action_start":
        return "." not in entity_id or entity_id.startswith("automation.") or gate.is_door(entity_id)
    if op == "timed_action_change":
        end = body.get("end")
        return _changes_timer(entity_id, end if isinstance(end, str) else None, gate)
    if op == "vacuum_clean":
        return gate.asks(entity_id or "vacuum.")
    if op == "remote_command":
        return body.get("action") != "hold_stop" and ("." not in entity_id or gate.is_door(entity_id) or _says_door(body, gate))
    if op == "light_favorite_apply":
        # It moves a cover too.
        return "." not in entity_id or gate.is_door(entity_id)
    if op == "camera_act":
        return body.get("action") not in ("siren_off", "light_on", "light_off", "preset", "move")
    if op == "house_lock_up":
        return body.get("arm") is not False
    if op == "put_back_do":
        return body.get("confirmed") not in (None, [])
    return True


def _domain(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def _changes_timer(entity_id: str, change: str | None, gate: Gate) -> bool:
    """A running timer: its end now, its end dropped, or more time."""
    if "." not in entity_id:
        return True
    if entity_id.startswith("automation."):
        # One that was paused goes on.
        return change != "now"
    if not gate.is_door(entity_id):
        return False
    end = gate.timer_end(entity_id)
    if change == "now":
        return end not in ("lock", "close", "dock") and not (end == "off" and _is_safe_off(entity_id, gate))
    return change != "cancel" or end not in ("unlock", "open", "start", "press", "run")


def _service_opens(body: Mapping[str, Any], gate: Gate) -> bool:
    domain, service = (str(body.get(key) or "").lower() for key in ("domain", "service"))
    if not domain or not service:
        return True
    call = f"{domain}.{service}"
    ids, unclear = _targets(body, gate)
    if call in _SHUTS or _sets_shut(call, body):
        return False
    if call in ("switch.turn_off", "homeassistant.turn_off") and ids and not unclear and all(_is_safe_off(one, gate) for one in ids):
        return False
    if domain == "script" and service not in ("turn_on", "turn_off", "toggle", "reload"):
        return gate.is_door(f"script.{service}")
    if any(gate.asks(one) for one in ids):
        return True
    if domain in ("lock", "alarm_control_panel", "valve"):
        return True
    if domain == "calendar":
        return service != "get_events"
    if domain in ("siren", "vacuum", "lawn_mower"):
        return unclear
    if domain == "cover" and service in ("stop_cover", "stop_cover_tilt"):
        return False
    if domain == "automation":
        # One that is turned off may be the one that locks up at night.
        return service not in ("trigger", "turn_on") or unclear or any(gate.is_door(one) for one in ids)
    if domain in _MOVES and service not in _MOVES[domain]:
        return True
    if domain == "homeassistant":
        return unclear or any(gate.is_door(one) or one.startswith("automation.") for one in ids)
    if domain in ("cover", "script", "scene", "button", "input_button", "switch", "input_boolean"):
        return unclear or any(gate.is_door(one) for one in ids)
    if domain == "camera":
        return service not in ("turn_on", "snapshot", "record", "play_stream", "enable_motion_detection")
    data = body.get("service_data")
    data = data if isinstance(data, Mapping) else {}
    if domain == "remote" and _says_door(data, gate):
        return True
    if domain in ("select", "input_select") and isinstance(data.get("option"), str) and gate.sounds(data["option"]):
        return True
    if service == "play_media" and str(data.get("media_content_type") or "").lower() in _SPOKEN:
        return True
    # A lamp's service that names no lamp does nothing.
    return domain not in PLAIN or unclear and (domain in _HELPERS or _names_any(body)) or any(gate.is_door(one) for one in ids)


def _says_door(data: Mapping[str, Any], gate: Gate) -> bool:
    """A remote can send a garage's code. Its words say what for; a code that was
    never given a name says nothing."""
    words: list[str] = []
    for key in ("device", "command", "activity"):
        held = data.get(key)
        words += [str(one) for one in held] if isinstance(held, list | tuple) else [str(held)] if held is not None else []
    return any(one.lower().startswith("b64:") for one in words) or gate.sounds(" ".join(words))


def _is_safe_off(entity_id: str, gate: Gate) -> bool:
    """Off makes a siren quiet and shuts the water. Not said of every switch: a
    magnet that holds a door opens when it is off."""
    domain, _, name = entity_id.partition(".")
    words = set(name.split("_"))
    if domain == "siren":
        return True
    return (
        domain == "switch"
        and not gate.asks(entity_id)
        and bool(words & {"siren", "sirens", "valve", "valves"})
        and not words & {"alarm", "lock", "magnet", "arm", "armed", "enable", "enabled"}
    )


def _sets_shut(call: str, body: Mapping[str, Any]) -> bool:
    key = _TO_ZERO.get(call)
    if key is None:
        return False
    data = body.get("service_data")
    named = [held[key] for held in (body, data) if isinstance(held, Mapping) and held.get(key) is not None]
    return bool(named) and all(isinstance(one, int | float) and not isinstance(one, bool) and one == 0 for one in named)


_WIDE = ("area_id", "device_id", "floor_id", "label_id")


def _parts(body: Mapping[str, Any]) -> list[Mapping[str, Any]]:
    data = body.get("service_data")
    data = data if isinstance(data, Mapping) else {}
    return [one for one in (body, body.get("target"), data, data.get("target")) if isinstance(one, Mapping)]


def _names_any(body: Mapping[str, Any]) -> bool:
    return any(part.get(key) is not None for part in _parts(body) for key in ("entity_id", *_WIDE))


def _targets(body: Mapping[str, Any], gate: Gate) -> tuple[list[str], bool]:
    """The entities a call reaches, and whether that is not clear: it names none,
    or a template. An area, a floor, a device and a label count as what is in them."""
    ids: list[str] = []
    wide: dict[str, list[str]] = {}
    unclear = False
    for part in _parts(body):
        held = part.get("entity_id")
        if isinstance(held, str):
            ids += [one.strip().lower() for one in held.split(",")] if held else []
        elif isinstance(held, list) and all(isinstance(one, str) for one in held):
            ids += [one.strip().lower() for one in held]
        elif held is not None:
            unclear = True
        for key in _WIDE:
            held = part.get(key)
            if isinstance(held, str):
                wide.setdefault(key, []).append(held)
            elif isinstance(held, list) and all(isinstance(one, str) for one in held):
                wide.setdefault(key, []).extend(held)
            elif held is not None:
                unclear = True
    unclear = unclear or not ids and not wide or any(one != "all" and not _ENTITY_ID.fullmatch(one) for one in ids)
    known = [one for one in ids if one != "all"]
    domain = str(body.get("domain") or "").lower()
    for target in [{"entity_id": "all"}] * ("all" in ids) + [wide] * bool(wide):
        found = gate.things(target)
        if found is None:
            unclear = True
        else:
            # A lamp's service reaches the lamps of a room.
            known += [one for one in found if domain == "homeassistant" or _domain(one) == domain]
    return [one for one in known if _ENTITY_ID.fullmatch(one)], unclear


def asked_of(document: Any) -> dict[str, bool]:
    """What the tiles of a device's pages ask about before they run it, where
    somebody said so. One tile that asks is enough."""
    said: dict[str, bool] = {}
    pages = document.get("pages") if isinstance(document, Mapping) else None
    for page in pages if isinstance(pages, list) else ():
        items = page.get("items") if isinstance(page, Mapping) else None
        for item in items if isinstance(items, list) else ():
            asks = item.get("requiresConfirmation") if isinstance(item, Mapping) else None
            if not isinstance(asks, bool):
                continue
            slide = item.get("slide")
            slides = [slide.get(key) for key in ("upOn", "sideOn")] if isinstance(slide, Mapping) else []
            touched = [item.get("tapDoes"), item.get("holdDoes"), *slides]
            for one in (item, *touched):
                entity_id = one.get("entityId") if isinstance(one, Mapping) else None
                if isinstance(entity_id, str) and _ENTITY_ID.fullmatch(entity_id):
                    said[entity_id] = asks or said.get(entity_id, False)
    return said
