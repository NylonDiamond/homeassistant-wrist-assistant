"""An automation's last runs, in plain words.

The signed op ``automation_runs`` (``{entity_id}``, capability
``automation_runs``) gives the newest five runs of one automation, newest
first:

``{"id", "t": epoch, "why": "Motion in the Hallway", "result", "detail"?,
"steps"?: [{"what", "ok"}]}``, where ``result`` is

- ``ran``,
- ``stopped``: a condition stopped it, and ``detail`` says which one in words
  that go after "Stopped:" ("nobody was home"),
- ``failed``: ``detail`` has Home Assistant's own words,
- ``running``: still at it.

``steps`` are its conditions and actions in order. ``ok`` is false for the one
that failed or stopped it and for each that did not run after that.

The runs are the traces Home Assistant keeps of an automation with an ``id``
(``components/trace``, five each unless the automation says otherwise). With
none kept ``runs`` is empty and ``last_triggered`` is all there is.

**A trace holds everything**: the rendered templates, codes and passwords from
``secrets.yaml``, whole messages. Nothing of that goes out. Words are made from
names, states and the kind of step, never from a step's data, and Home
Assistant's own error goes through :func:`error_words` first. A thing the
device's user may not read is "something".

:func:`build_run` is pure and tested with traces of a real Home Assistant.
"""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from datetime import datetime
from functools import cache, partial
from typing import Any

from .house import HouseError

MAX_RUNS = 5
MAX_STEPS = 40
MAX_WORDS = 90
MAX_ERROR = 160
# How deep steps in steps are read.
MAX_DEPTH = 6

RAN = "ran"
STOPPED = "stopped"
FAILED = "failed"
RUNNING = "running"

SOMETHING = "something"


@dataclass
class Names:
    """What the words need to know of the home. Each gives None for a thing
    that is gone, or that the user may not read."""

    entity: Callable[[str], str | None]
    device_class: Callable[[str], str | None] = lambda _entity_id: None
    area_of: Callable[[str], str | None] = lambda _entity_id: None
    area: Callable[[str], str | None] = lambda _area_id: None
    device: Callable[[str], str | None] = lambda _device_id: None
    # "7:00 AM" in the home's time zone.
    clock: Callable[[float], str] = lambda _when: ""
    # The automation or script whose run has this context, by name.
    run_of: Callable[[str], str | None] = lambda _context_id: None
    # A text without the things this user may not read.
    without_private: Callable[[str], str] = lambda text: text


# ── small helpers ─────────────────────────────────────────────────────


def _map(raw: Any) -> Mapping[str, Any]:
    return raw if isinstance(raw, Mapping) else {}


def _list(raw: Any) -> list[Any]:
    """A YAML value that may be one thing or a list of them."""
    if raw is None:
        return []
    return list(raw) if isinstance(raw, (list, tuple)) else [raw]


def _get(raw: Mapping[str, Any], *keys: str) -> Any:
    return next((raw[key] for key in keys if key in raw), None)


def _field(raw: Any, key: str) -> Any:
    """A field of a State or a Context, which a restored trace has as a dict."""
    return raw.get(key) if isinstance(raw, Mapping) else getattr(raw, key, None)


def _plain(raw: Any) -> str | None:
    """Text that is not a template."""
    if not isinstance(raw, str) or not raw.strip() or "{{" in raw or "{%" in raw:
        return None
    return " ".join(raw.split())


def _said(names: Names, raw: Any) -> str | None:
    """Text somebody wrote in the automation, without what this user may not read."""
    text = _plain(raw)
    return None if text is None else names.without_private(text)


def _ids(raw: Any) -> list[str]:
    """The ids of an ``entity_id``, ``area_id`` or ``device_id``."""
    found: list[str] = []
    for item in _list(raw):
        text = _plain(item)
        if text is not None:
            found += [part.strip() for part in text.split(",") if part.strip()]
    return found


def _number(raw: Any) -> str | None:
    if isinstance(raw, bool):
        return None
    if isinstance(raw, str):
        try:
            raw = float(raw)
        except ValueError:
            return None
    return f"{raw:g}" if isinstance(raw, (int, float)) else None


def _short(text: str, limit: int = MAX_WORDS) -> str:
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def _upper(text: str) -> str:
    return text[:1].upper() + text[1:]


def _when(raw: Any) -> float | None:
    if isinstance(raw, datetime):
        return raw.timestamp()
    if isinstance(raw, str):
        try:
            return datetime.fromisoformat(raw).timestamp()
        except ValueError:
            return None
    return None


def _named(names: Names, ids: Iterable[str]) -> str:
    """"Kitchen Light", "Kitchen Light and Lamp", "Kitchen Light and 3 more"."""
    ids = list(dict.fromkeys(ids))
    found = list(dict.fromkeys(name for item in ids if (name := names.entity(item))))
    if not found:
        return SOMETHING
    if len(ids) == 1:
        return found[0]
    if len(ids) == 2 and len(found) == 2:
        return f"{found[0]} and {found[1]}"
    return f"{found[0]} and {len(ids) - 1} more"


def _time_words(seconds: float) -> str:
    seconds = round(seconds)
    parts = []
    for size, name in ((3600, "hour"), (60, "minute"), (1, "second")):
        count, seconds = divmod(seconds, size)
        if count:
            parts.append(f"{count} {name}{'' if count == 1 else 's'}")
    return " ".join(parts[:2]) or "a moment"


_UNITS = {"days": 86400, "hours": 3600, "minutes": 60, "seconds": 1, "milliseconds": 0.001}


def _seconds(raw: Any) -> float | None:
    """A duration of the config: ``"00:05:00"``, seconds, or ``{minutes: 5}``."""
    if isinstance(raw, Mapping):
        total = 0.0
        for key, value in raw.items():
            number = _number(value)
            if key not in _UNITS or number is None:
                return None
            total += float(number) * _UNITS[key]
        return total
    number = _number(raw)
    if number is not None:
        return float(number)
    if isinstance(raw, str) and (found := re.fullmatch(r"([+-]?)(\d+):(\d\d)(?::(\d\d)(?:\.\d+)?)?", raw.strip())):
        sign, hours, minutes, seconds = found.groups()
        total = int(hours) * 3600 + int(minutes) * 60 + int(seconds or 0)
        return -total if sign == "-" else total
    return None


# ── states ────────────────────────────────────────────────────────────

_OPENINGS = {"door", "window", "garage_door", "garage", "opening", "gate"}
_SEEN = {"motion", "occupancy", "presence", "moving"}
# What a state is called after "is", "was" and "is now".
_STATE_WORDS = {"on": "on", "off": "off", "not_home": "away", "home": "home", "unavailable": "offline", "unknown": "unknown"}
# What happened when a thing went to this state.
_TURNED = {
    "on": "turned on", "off": "turned off", "open": "opened", "closed": "closed", "locked": "was locked",
    "unlocked": "was unlocked", "home": "came home", "not_home": "left", "playing": "started playing",
    "paused": "was paused", "unavailable": "went offline",
}


# A text somebody typed can be a code: it is never said.
_TYPED = ("input_text.", "text.")


def _state_words(names: Names, entity_id: str, state: str) -> str:
    kind = names.device_class(entity_id)
    if entity_id.startswith("binary_sensor.") and state in ("on", "off"):
        if kind in _OPENINGS:
            return "open" if state == "on" else "closed"
        if kind is not None and kind not in _SEEN:
            return f"on ({kind.replace('_', ' ')})" if state == "on" else f"off ({kind.replace('_', ' ')})"
    return _STATE_WORDS.get(state, state.replace("_", " "))


def _went(names: Names, entity_id: str, state: str | None) -> str:
    """A thing that went to ``state``: "Front Door opened"."""
    name = names.entity(entity_id)
    if name is None:
        return "Something changed"
    if state is None or entity_id.startswith(_TYPED):
        return f"{name} changed"
    kind = names.device_class(entity_id)
    if entity_id.startswith("binary_sensor.") and state in ("on", "off"):
        if kind in _SEEN:
            return _seen(names, entity_id, name) if state == "on" else f"No more motion: {name}"
        if kind in _OPENINGS:
            return f"{name} {'opened' if state == 'on' else 'closed'}"
    if (words := _TURNED.get(state)) is not None:
        return f"{name} {words}"
    return f"{name} is now {_state_words(names, entity_id, state)}"


def _seen(names: Names, entity_id: str, name: str) -> str:
    area = names.area_of(entity_id)
    if area is None:
        return name if "motion" in name.lower() else f"Motion: {name}"
    own = "'s" in area or "’s" in area or area.lower().startswith(("the ", "my "))
    return f"Motion in {'' if own else 'the '}{area}"


# ── why it ran ────────────────────────────────────────────────────────

_KEY_WORDS = {
    "crossed_threshold": "crossed a limit", "became_low": "got low", "no_longer_low": "is no longer low",
}


def _key_words(key: str) -> str:
    """The words of a trigger key such as ``turned_on`` or ``shade_opened``."""
    for end, words in _KEY_WORDS.items():
        if key == end:
            return words
        if key.endswith(f"_{end}"):
            return f"{key[: -len(end) - 1].replace('_', ' ')} {words}"
    return key.replace("_", " ").strip()


def _trigger(trace: Mapping[str, Any]) -> tuple[Mapping[str, Any], Mapping[str, Any]]:
    """What the trigger said, and its config when it is found."""
    steps = _map(trace.get("trace"))
    path = next((key for key in steps if key == "trigger" or key.startswith("trigger/")), None)
    if path is None:
        return {}, {}
    first = _map(next(iter(_list(steps[path])), None))
    said = _map(_map(first.get("changed_variables")).get("trigger"))
    config = _list(_get(_map(trace.get("config")), "triggers", "trigger"))
    index = path.partition("/")[2]
    found = _map(config[int(index)]) if index.isdigit() and int(index) < len(config) else {}
    return said, found if "triggers" not in found else {}


def why(trace: Mapping[str, Any], names: Names) -> str:
    """Why it ran: "Motion in the Hallway", "At 7:00 AM", "Run by hand"."""
    return _short(_why(trace, names))


def _why(trace: Mapping[str, Any], names: Names) -> str:
    said, config = _trigger(trace)
    platform = said.get("platform")
    if not isinstance(platform, str):
        platform = None if not trace.get("trigger") else _plain(_get(config, "trigger", "platform")) or ""
    if platform is None:
        parent = _field(trace.get("context"), "parent_id")
        name = names.run_of(parent) if isinstance(parent, str) else None
        return f"Run by {name}" if name else "Run by hand"
    alias = _said(names, _get(config, "alias"))
    if alias is not None:
        return alias

    entity_id = said.get("entity_id")
    entity_id = entity_id if isinstance(entity_id, str) and "." in entity_id else None
    started = _when(_map(trace.get("timestamp")).get("start"))

    if platform == "state" and entity_id is not None:
        before, after = _field(said.get("from_state"), "state"), _field(said.get("to_state"), "state")
        return _went(names, entity_id, after if isinstance(after, str) and after != before else None)
    if platform == "numeric_state" and entity_id is not None:
        name = names.entity(entity_id) or SOMETHING
        above, below = _number(said.get("above")), _number(said.get("below"))
        if above is not None and below is not None:
            return _upper(f"{name} got between {above} and {below}")
        if above is not None or below is not None:
            return _upper(f"{name} went {'above' if above is not None else 'below'} {above or below}")
        return _upper(f"{name} changed")
    if platform == "time":
        return f"At {names.clock(started)}" if started is not None else "At its time"
    if platform == "time_pattern":
        return "On its schedule"
    if platform == "sun":
        event = "sunset" if said.get("event") == "sunset" else "sunrise"
        offset = _seconds(_get(config, "offset")) or 0
        if offset:
            return f"{_upper(_time_words(abs(offset)))} {'before' if offset < 0 else 'after'} {event}"
        return f"At {event}"
    if platform == "template":
        return "A template came true"
    if platform == "homeassistant":
        return "Home Assistant stopped" if said.get("event") == "shutdown" else "Home Assistant started"
    if platform == "event":
        event = _said(names, _get(config, "event_type"))
        return f"The event {event}" if event is not None else "An event"
    if platform == "zone" and entity_id is not None:
        name = names.entity(entity_id) or "Someone"
        zone = _plain(_get(config, "zone"))
        place = (names.entity(zone) if zone is not None else None) or "a place"
        return f"{name} {'left' if said.get('event') == 'leave' else 'got to'} {place}"
    if platform == "device":
        name = names.device(said.get("device_id") or _get(config, "device_id") or "") or "A device"
        kind = _plain(_get(config, "type"))
        return f"{name}: {_key_words(kind)}" if kind is not None else name
    if platform == "calendar":
        return "A calendar event ended" if said.get("event") == "end" else "A calendar event started"
    if (words := _PLATFORMS.get(platform)) is not None:
        return words
    if "." in platform:
        domain, key = platform.split(".", 1)
        if domain == "sun":
            return _upper(key.replace("_", " "))
        words = _key_words(key)
        if entity_id is None:
            return _upper(f"{domain.replace('_', ' ')} {words}")
        name = names.entity(entity_id)
        if name is None:
            return "Something changed"
        if domain in ("motion", "occupancy") and key == "detected":
            return _seen(names, entity_id, name)
        return f"{name} {words}"
    return "One of its triggers"


_PLATFORMS = {
    "webhook": "A webhook",
    "mqtt": "An MQTT message",
    "tag": "A tag was scanned",
    "conversation": "A voice command",
    "persistent_notification": "A notification",
    "geo_location": "Something came near",
}


# ── conditions ────────────────────────────────────────────────────────

_GROUPS = ("and", "or", "not")


def _condition_kind(config: Any) -> str:
    if not isinstance(config, Mapping):
        return "template"
    kind = config.get("condition")
    if isinstance(kind, str):
        return "template" if "{" in kind else kind
    return next((group for group in _GROUPS if group in config), "template")


def _children(config: Any) -> list[Any]:
    config = _map(config)
    return _list(_get(config, "conditions", *_GROUPS))


def _result(trace: Mapping[str, Any], path: str) -> Mapping[str, Any]:
    """What a path last said."""
    found = _list(_map(trace.get("trace")).get(path))
    return _map(_map(found[-1]).get("result")) if found else {}


def _error(trace: Mapping[str, Any], path: str) -> str | None:
    found = _list(_map(trace.get("trace")).get(path))
    error = _map(found[-1]).get("error") if found else None
    return error if isinstance(error, str) and error else None


def _passed(trace: Mapping[str, Any], path: str) -> bool:
    return _result(trace, path).get("result") is True and _error(trace, path) is None


def check_words(config: Any, names: Names) -> str:
    """A condition as a step: "Check that Front Door is locked"."""
    return f"Check {_check(config, names)}"


def _check(config: Any, names: Names) -> str:
    alias = _said(names, _map(config).get("alias"))
    if alias is not None:
        return f"“{alias}”"
    kind = _condition_kind(config)
    config = _map(config)
    ids = _ids(config.get("entity_id"))
    if kind == "state" and ids and "attribute" not in config:
        wanted = [word for word in (_plain(item) for item in _list(config.get("state"))) if word is not None]
        name = _named(names, ids)
        if name == SOMETHING or not wanted:
            return "the state of something"
        if ids[0].startswith(_TYPED):
            return f"the text of {name}"
        verb = "is" if len(ids) == 1 else "are"
        return f"that {name} {verb} {' or '.join(_state_words(names, ids[0], word) for word in wanted[:3])}"
    if kind == "numeric_state" and ids:
        above, below = _number(config.get("above")), _number(config.get("below"))
        if ids == ["zone.home"] and above == "0" and below is None:
            return "that somebody is home"
        if ids == ["zone.home"] and below == "1" and above is None:
            return "that nobody is home"
        limits = [f"above {above}"] * (above is not None) + [f"below {below}"] * (below is not None)
        name = _named(names, ids)
        return f"that {name} is {' and '.join(limits)}" if limits and name != SOMETHING else f"the value of {name}"
    if kind == "zone" and ids:
        zones = _ids(config.get("zone"))
        return f"that {_named(names, ids)} is at {_named(names, zones)}"
    if kind in _GROUPS:
        count = len(_children(config))
        if count == 1 and kind != "not":
            return _check(_children(config)[0], names)
        return {"and": f"{count} things", "or": f"for one of {count} things", "not": "that something is not so"}[kind]
    if kind in _CHECKS:
        return _CHECKS[kind]
    if "." in kind:
        found = _ids(_map(config.get("target")).get("entity_id"))
        name = _named(names, found) if found else kind.split(".", 1)[0].replace("_", " ")
        return f"that {name} {_is_words(kind)}"
    return "something"


_CHECKS = {
    "time": "the time",
    "sun": "where the sun is",
    "template": "a template",
    "trigger": "what started it",
    "device": "a device",
}


def _is_words(kind: str) -> str:
    """``light.is_on`` as "is on", ``cover.shade_is_open`` as "shade is open"."""
    return kind.split(".", 1)[1].replace("_", " ")


def _was_words(kind: str) -> str | None:
    """Why ``light.is_on`` was not so: "was not on"."""
    key = f"_{kind.split('.', 1)[1]}_"
    before, is_word, after = key.partition("_is_")
    if not is_word:
        return None
    before, after = before.strip("_").replace("_", " "), after.strip("_").replace("_", " ")
    words = f"was {after[4:]}" if after.startswith("not ") else f"was not {after}"
    return f"{before} {words}".strip()


def stop_words(trace: Mapping[str, Any], config: Any, path: str, names: Names) -> str:
    """Why this condition stopped it, to go after "Stopped:"."""
    return _short(_stop(trace, config, path, names, 0))


def _stop(trace: Mapping[str, Any], config: Any, path: str, names: Names, depth: int) -> str:
    generic = "a check did not pass"
    alias = _said(names, _map(config).get("alias"))
    if alias is not None:
        return f"“{alias}” was not so"
    kind = _condition_kind(config)
    config = _map(config)
    if kind in _GROUPS and depth < MAX_DEPTH:
        for index, child in enumerate(_children(config)):
            below = f"{path}/conditions/{index}"
            if below in _map(trace.get("trace")) and _passed(trace, below) is (kind == "not"):
                return _stop(trace, child, below, names, depth + 1)
        return generic
    if kind in ("state", "numeric_state", "zone"):
        return _stopped_by_state(trace, kind, config, path, names) or generic
    if kind in ("time", "sun"):
        return "it was not the right time" if kind == "time" else "it was not the right time of day"
    if kind == "trigger":
        return "something else started it"
    if "." in kind:
        found = _ids(_map(config.get("target")).get("entity_id"))
        name, words = _named(names, found) if found else None, _was_words(kind)
        if name is not None and name != SOMETHING and words is not None:
            return f"{name} {words}"
    return generic


def _stopped_by_state(
    trace: Mapping[str, Any], kind: str, config: Mapping[str, Any], path: str, names: Names
) -> str | None:
    ids = _ids(config.get("entity_id"))
    # The one that decided is the last one looked at.
    seen = [index for index in range(len(ids)) if f"{path}/entity_id/{index}" in _map(trace.get("trace"))]
    index = seen[-1] if seen else 0
    if index >= len(ids):
        return None
    entity_id, below = ids[index], f"{path}/entity_id/{index}"
    name = names.entity(entity_id)
    if "unknown entity" in (_error(trace, below) or _error(trace, path) or ""):
        return "something it checks is gone"
    if name is None:
        return None
    state = _result(trace, below).get("state")
    if kind == "zone":
        return f"{name} was somewhere else"
    if entity_id == "zone.home":
        number = _number(state)
        return None if number is None else "nobody was home" if number == "0" else "somebody was home"
    if kind == "numeric_state":
        number = _number(state)
        return f"{name} was {number}" if number is not None else f"{name} had no value"
    if not isinstance(state, str) or "attribute" in config or entity_id.startswith(_TYPED):
        return f"{name} was not as it should be"
    if entity_id.startswith(("person.", "device_tracker.")) and state in ("home", "not_home"):
        return f"{name} was {'home' if state == 'home' else 'not home'}"
    wanted = _list(config.get("state"))
    if "for" in config and state in wanted:
        return f"{name} was {_state_words(names, entity_id, state)} for too short a time"
    return f"{name} was {_state_words(names, entity_id, state)}"


# ── actions ───────────────────────────────────────────────────────────

_VERBS = {
    "turn_on": "Turn on", "turn_off": "Turn off", "toggle": "Switch", "media_play": "Play on",
    "media_pause": "Pause", "media_stop": "Stop", "media_play_pause": "Play or pause", "play_media": "Play something on",
    "volume_set": "Set the volume of", "volume_mute": "Mute", "volume_up": "Turn up", "volume_down": "Turn down",
    "select_source": "Choose the source of", "select_option": "Choose an option of", "set_value": "Set",
    "set_temperature": "Set the temperature of", "set_hvac_mode": "Set the mode of", "set_fan_mode": "Set the fan of",
    "set_preset_mode": "Set the preset of", "set_humidity": "Set the humidity of", "set_percentage": "Set the speed of",
    "set_cover_position": "Move", "set_cover_tilt_position": "Tilt", "set_valve_position": "Move", "press": "Press",
    "return_to_base": "Send home", "snapshot": "Take a picture with", "record": "Record with",
    "alarm_disarm": "Disarm", "alarm_arm_home": "Arm", "alarm_arm_away": "Arm", "alarm_arm_night": "Arm",
    "increment": "Count up", "decrement": "Count down", "update_entity": "Read again",
}
_WHOLE = {
    "persistent_notification.create": "Show a notification",
    "homeassistant.restart": "Restart Home Assistant",
    "system_log.write": "Write to the log",
    "logbook.log": "Write to the logbook",
    "rest_command": "Send a web request",
    "shell_command": "Run a command",
    "python_script": "Run a Python script",
    "mqtt.publish": "Send an MQTT message",
    "input_boolean.reload": "Read the settings again",
}


# The things of a domain in a room: "lights in Living Room".
_MANY = {
    "light": "lights", "switch": "switches", "cover": "covers", "fan": "fans", "lock": "locks",
    "media_player": "players", "climate": "heating", "vacuum": "vacuums", "siren": "sirens", "valve": "valves",
}


def _target_words(names: Names, domain: str, *sources: Any) -> str | None:
    """Who a call is for. None: it has no target at all."""
    for source in map(_map, sources):
        if ids := _ids(source.get("entity_id")):
            return "everything" if ids == ["all"] else _named(names, ids)
        for key, find in (("area_id", names.area), ("device_id", names.device)):
            if ids := _ids(source.get(key)):
                found = [name for item in ids if (name := find(item))]
                if not found:
                    return SOMETHING
                more = f" and {len(ids) - 1} more" if len(ids) > 1 else ""
                return f"{f'{_MANY.get(domain, "things")} in ' if key == 'area_id' else ''}{found[0]}{more}"
        if source.get("label_id") or source.get("floor_id"):
            return SOMETHING
    return None


def _call_words(step: Mapping[str, Any], result: Mapping[str, Any], names: Names) -> str:
    params = _map(result.get("params"))
    action = _plain(_get(step, "action", "service")) or ""
    domain, _, service = action.partition(".")
    if isinstance(params.get("domain"), str) and isinstance(params.get("service"), str):
        domain, service = params["domain"], params["service"]
    if not service:
        return "Do something"
    target = _target_words(
        names, domain, params.get("target"), step.get("target"), {"entity_id": step.get("entity_id")}, step.get("data")
    )
    if (words := _WHOLE.get(f"{domain}.{service}") or _WHOLE.get(domain)) is not None:
        return words
    if domain == "notify":
        return "Send a notification"
    if domain == "tts":
        return "Say something"
    if domain == "script" and service not in ("turn_on", "turn_off", "toggle", "reload"):
        return f"Run {names.entity(f'script.{service}') or 'a script'}"
    if (domain, service) in (("script", "turn_on"), ("automation", "trigger")):
        return f"Run {target or SOMETHING}"
    verb = _VERBS.get(service)
    if verb is None:
        # open_cover, close_valve, start, lock.
        plain = service.removesuffix(f"_{domain}").replace("_", " ")
        if target is None:
            return f"{_upper(domain.replace('_', ' '))}: {plain}"
        verb = _upper(plain)
    return f"{verb} {target or SOMETHING}"


def _wait_result(trace: Mapping[str, Any], path: str) -> Mapping[str, Any]:
    return _map(_result(trace, path).get("wait"))


def _leaf_words(trace: Mapping[str, Any], step: Any, path: str, names: Names) -> str:
    if not isinstance(step, Mapping) or _is_condition(step):
        return check_words(step, names)
    alias = _said(names, step.get("alias"))
    if alias is not None:
        return alias
    result = _result(trace, path)
    if "action" in step or "service" in step:
        return _call_words(step, result, names)
    if "delay" in step:
        seconds = result.get("delay")
        if not isinstance(seconds, (int, float)):
            seconds = _seconds(step["delay"])
        return f"Wait {_time_words(seconds)}" if seconds is not None else "Wait"
    if "wait_template" in step or "wait_for_trigger" in step:
        words = "Wait for a template" if "wait_template" in step else "Wait for something to happen"
        gave_up = path in _map(trace.get("trace")) and _wait_result(trace, path).get("completed") is False
        return f"{words}, it took too long" if gave_up and trace.get("state") != "running" else words
    if "scene" in step:
        return f"Turn on {_named(names, _ids(step['scene']))}"
    if "event" in step:
        event = _said(names, step["event"])
        return f"Send the event {event}" if event is not None else "Send an event"
    if "stop" in step:
        return "Stop here"
    if "variables" in step:
        return "Set its values"
    if "device_id" in step:
        name = names.device(step["device_id"]) if isinstance(step["device_id"], str) else None
        kind = _plain(step.get("type"))
        return f"{name or 'A device'}: {kind.replace('_', ' ')}" if kind is not None else f"Use {name or 'a device'}"
    if "set_conversation_response" in step:
        return "Answer"
    for key, words in _BLOCKS.items():
        if key in step:
            return words
    return "Do something"


_BLOCKS = {
    "choose": "Choose what to do",
    "if": "Do something if a check passes",
    "repeat": "Repeat some steps",
    "parallel": "Do some steps together",
    "sequence": "Do some steps",
}


def _is_condition(step: Any) -> bool:
    if not isinstance(step, Mapping):
        return True
    return "condition" in step or any(group in step for group in _GROUPS)


class _Steps:
    """The steps of one run, read from its config along its trace."""

    def __init__(self, trace: Mapping[str, Any], names: Names) -> None:
        self.trace = trace
        self.names = names
        self.seen = _map(trace.get("trace"))
        self.rows: list[dict[str, Any]] = []

    def add(self, what: str, ok: bool) -> None:
        if len(self.rows) < MAX_STEPS:
            self.rows.append({"what": _short(_upper(what)), "ok": ok})

    def conditions(self) -> None:
        for index, config in enumerate(_list(_get(_map(self.trace.get("config")), "conditions", "condition"))):
            if _map(config).get("enabled") is not False:
                self.add(check_words(config, self.names), _passed(self.trace, f"condition/{index}"))

    def actions(self) -> None:
        self.walk(_list(_get(_map(self.trace.get("config")), "actions", "action")), "action", 0)

    def walk(self, steps: list[Any], path: str, depth: int) -> None:
        for index, step in enumerate(steps):
            self.step(step, f"{path}/{index}", depth)

    def step(self, step: Any, path: str, depth: int) -> None:
        result = _result(self.trace, path)
        if _map(step).get("enabled") is False or result.get("enabled") is False:
            return
        if depth < MAX_DEPTH and path in self.seen and isinstance(step, Mapping) and self.block(step, path, result, depth):
            return
        ok = path in self.seen and _error(self.trace, path) is None
        if _is_condition(step):
            ok = ok and _passed(self.trace, path)
        self.add(_leaf_words(self.trace, step, path, self.names), ok)

    def block(self, step: Mapping[str, Any], path: str, result: Mapping[str, Any], depth: int) -> bool:
        """Steps inside a step: only the way it took. False: it is no block."""
        alias = _said(self.names, step.get("alias"))
        if "choose" in step:
            choice, options = result.get("choice"), _list(step["choose"])
            if choice == "default":
                self.head(alias)
                self.walk(_list(step.get("default")), f"{path}/default", depth + 1)
            elif isinstance(choice, int) and not isinstance(choice, bool) and choice < len(options):
                self.head(alias or _said(self.names, _map(options[choice]).get("alias")))
                self.walk(_list(_map(options[choice]).get("sequence")), f"{path}/choose/{choice}/sequence", depth + 1)
            elif _error(self.trace, path) is not None:
                return False
            else:
                self.add(alias or "Choose what to do, nothing fit", True)
            return True
        if "if" in step:
            choice = result.get("choice")
            if choice in ("then", "else"):
                self.head(alias)
                self.walk(_list(step.get(choice)), f"{path}/{choice}", depth + 1)
            elif _error(self.trace, path) is not None:
                return False
            else:
                self.add(alias or "Nothing to do, its check did not pass", True)
            return True
        if "repeat" in step:
            count = _number(_map(step["repeat"]).get("count"))
            self.head(alias or (f"Repeat {count} times" if count not in (None, "1") else "Repeat"))
            self.walk(_list(_map(step["repeat"]).get("sequence")), f"{path}/repeat/sequence", depth + 1)
            return True
        if "parallel" in step:
            self.head(alias)
            for index, branch in enumerate(_list(step["parallel"])):
                steps = _list(branch["sequence"]) if isinstance(branch, Mapping) and "sequence" in branch else [branch]
                self.walk(steps, f"{path}/parallel/{index}/sequence", depth + 1)
            return True
        if "sequence" in step:
            self.head(alias)
            self.walk(_list(step["sequence"]), f"{path}/sequence", depth + 1)
            return True
        return False

    def head(self, words: str | None) -> None:
        """The line over the steps of a block, when it has a name."""
        if words is not None:
            self.add(words, True)


# ── what went wrong ───────────────────────────────────────────────────

_SAID_NOTHING = "Home Assistant gave no reason"
# The raw things a trace's variables hold, none of which is ever shown.
_NOT_SECRET = frozenset({"this", "trigger", "context", "repeat", "wait"})
_TOKEN = re.compile(r"(?<![\w.])(?=[\w\-.=+/]*\d)[\w\-.=+/]{20,}")
_ID_IN_TEXT = re.compile(r"\b[a-z_]+\.[a-z0-9_]+\b")
_ADDRESS = re.compile(r"[a-z][a-z0-9+.\-]*://\S+", re.IGNORECASE)


def _low(text: str) -> str:
    """In small letters, and as long as it was."""
    low = text.lower()
    return low if len(low) == len(text) else "".join(small if len(small := one.lower()) == 1 else one for one in text)


class Private:
    """Takes the ids and the names of things a person may not read out of texts.

    ``things``: each thing's name and whether it may be read, which is asked only for
    a name that stands in a text. Each text is gone over once, word by word, and only
    the names with that word as their first are looked at, so thousands of names cost
    no more than a few."""

    def __init__(self, may_read: Callable[[str], bool], things: Iterable[tuple[str | None, Callable[[], bool]]]) -> None:
        self._may_read = may_read
        # By a name's first word, then by how far into the name that is and how long
        # the name is: each name, and who may read each thing of that name.
        self._names: dict[str, dict[tuple[int, int], dict[str, list[Callable[[], bool]]]]] = {}
        for name, may in things:
            low = _low(name or "")
            word = _WORD.search(low)
            if word is not None:
                size = word.start(), len(low)
                self._names.setdefault(word[0], {}).setdefault(size, {}).setdefault(low, []).append(may)

    def __call__(self, text: str) -> str:
        low, out, at = _low(text), [], 0
        for word in _WORD.finditer(low):
            if word.start() < at:
                continue
            start, end, is_private = self._found(low, word, at)
            if end is not None and is_private:
                out += [text[at:start], SOMETHING]
                at = end
            elif end is not None:
                out.append(text[at:end])
                at = end
        return "".join(out) + text[at:]

    def _found(self, low: str, word: re.Match[str], at: int) -> tuple[int, int | None, bool]:
        """The longest id or name that this word begins: where it stands, and whether
        it is private."""
        if (found := _ID_IN_TEXT.match(low, word.start())) is not None:
            return word.start(), found.end(), not self._may_read(found[0])
        names = self._names.get(word[0], {})
        for into, size in sorted(names, key=lambda one: one[1], reverse=True):
            start, end = word.start() - into, word.start() - into + size
            may = names[into, size].get(low[start:end]) if start >= at else None
            # Not when the name ends in the middle of a word.
            if may is not None and not (_is_word(low[end - 1]) and _is_word(low[end:end + 1])):
                return start, end, not all(one() for one in may)
        return word.start(), None, False


_WORD = re.compile(r"\w+")


def _is_word(one: str) -> bool:
    return one == "_" or one.isalnum()  # Not for the end of a text, which is "".


def error_words(
    error: str | None, hidden: Iterable[str] = (), private: Callable[[str], str] = lambda text: text
) -> str:
    """Home Assistant's own words, without what was sent: no template, no
    address, no token and none of the ``hidden`` texts. ``private`` takes out
    what this person may not read."""
    if not error or not error.strip():
        return _SAID_NOTHING
    if "template" in error.lower() or "{{" in error or "{%" in error:
        return "A template in it has an error"
    if error.strip() == "TimeoutError":
        return "It waited too long"
    text = private(" ".join(error.split()))
    for secret in sorted(hidden, key=len, reverse=True):
        text = text.replace(secret, "…")
    text = _ADDRESS.sub("an address", text)
    text = _TOKEN.sub("…", text)
    return _short(text, MAX_ERROR)


def _texts(held: Any, depth: int = 0) -> Iterable[str]:
    if depth > MAX_DEPTH:
        return
    if isinstance(held, Mapping):
        for value in held.values():
            yield from _texts(value, depth + 1)
    elif isinstance(held, (list, tuple, set)):
        for value in held:
            yield from _texts(value, depth + 1)
    elif isinstance(held, str):
        yield held
    elif isinstance(held, int) and not isinstance(held, bool) and abs(held) > 999:
        yield str(held)


_ID = re.compile(r"[a-z_]+\.[a-z0-9_]+")


def hidden_texts(trace: Mapping[str, Any]) -> set[str]:
    """Every text a step was sent or a variable held, and every text in the
    data of the config's steps."""
    found: set[str] = set()

    def note(held: Any) -> None:
        for text in _texts(held):
            text = text.strip()
            if len(text) > 2 and _ID.fullmatch(text) is None:
                found.add(text)
                found.add(" ".join(text.split()))

    def read(config: Any, depth: int) -> None:
        if depth > MAX_DEPTH * 2:
            return
        if isinstance(config, Mapping):
            for key, value in config.items():
                if key in ("data", "data_template", "event_data", "variables", "trigger_variables"):
                    note(value)
                else:
                    read(value, depth + 1)
        elif isinstance(config, (list, tuple)):
            for value in config:
                read(value, depth + 1)

    read(trace.get("config"), 0)
    note(trace.get("blueprint_inputs"))
    for elements in _map(trace.get("trace")).values():
        for element in map(_map, _list(elements)):
            result = _map(element.get("result"))
            note(_map(result.get("params")).get("service_data"))
            note(result.get("event_data"))
            note({k: v for k, v in _map(element.get("changed_variables")).items() if k not in _NOT_SECRET})
    return found


# ── one run ───────────────────────────────────────────────────────────

_NOT_RUN = {
    "failed_single": "it was still running",
    "failed_max_runs": "it was running too many times already",
    "cancelled": "it was stopped or started again",
}


def _step_at(config: Any, path: str) -> Any:
    """The config of a step or a condition from its path in the trace."""
    parts = path.split("/")
    here: Any = _map(config)
    for part in parts:
        if part.isdigit():
            held = _list(here)
            if int(part) >= len(held):
                return None
            here = held[int(part)]
        elif part == "condition" and "if" in parts:
            continue  # action/1/if/condition/0
        elif part in ("action", "condition"):
            here = _get(_map(here), f"{part}s", part)
        elif part == "sequence" and isinstance(here, Mapping) and "sequence" not in here:
            here = [here]  # parallel/0/sequence/0 of a branch that is one step
        elif part == "conditions" and isinstance(here, Mapping):
            here = _children(here)
        else:
            here = _map(here).get(part)
    return here


def _result_of(trace: Mapping[str, Any], names: Names) -> tuple[str, str | None]:
    if trace.get("state") == "running":
        return RUNNING, None
    how = trace.get("script_execution")
    if how in _NOT_RUN:
        return STOPPED, _NOT_RUN[how]
    if how == "disallowed_recursion_detected":
        return FAILED, "It would have started itself again"
    paths = _map(trace.get("trace"))
    error = trace.get("error") if isinstance(trace.get("error"), str) else None
    if error is None and how == "aborted":
        # A step that gave up does not count as the run's error there: an
        # error stop, or a wait that took too long.
        last = next((path for path in reversed(list(paths)) if path.startswith("action") and _error(trace, path)), None)
        error = _error(trace, last) if last is not None else None
    if error is not None or how == "error":
        return FAILED, error_words(error, hidden_texts(trace), names.without_private)
    if how == "failed_conditions" or (how is None and not any(path.startswith("action") for path in paths)):
        for index, config in enumerate(_list(_get(_map(trace.get("config")), "conditions", "condition"))):
            path = f"condition/{index}"
            if path in paths and not _passed(trace, path):
                return STOPPED, stop_words(trace, config, path, names)
        return STOPPED, "a check did not pass"
    if how == "aborted":
        for path in reversed(list(paths)):
            if path.startswith("action") and re.search(r"/\d+$", path) and _result(trace, path).get("result") is False:
                # The leaf is in the condition: go up to the step.
                top = re.sub(r"(/(entity_id|conditions)/\d+)+$", "", path)
                return STOPPED, stop_words(trace, _step_at(trace.get("config"), top), top, names)
        return STOPPED, "a check did not pass"
    return RAN, None


def build_run(trace: Mapping[str, Any], names: Names) -> dict[str, Any] | None:
    """One run of the reply from one of Home Assistant's traces (its
    ``as_extended_dict``). None: it is no run."""
    when = _when(_map(trace.get("timestamp")).get("start"))
    run_id = trace.get("run_id")
    if when is None or not isinstance(run_id, str) or trace.get("not_triggered"):
        return None
    result, detail = _result_of(trace, names)
    run: dict[str, Any] = {"id": run_id, "t": round(when, 3), "why": why(trace, names), "result": result}
    if detail is not None:
        run["detail"] = detail
    steps = _Steps(trace, names)
    steps.conditions()
    steps.actions()
    if steps.rows:
        run["steps"] = steps.rows
    return run


def build_runs(traces: Iterable[Mapping[str, Any]], names: Names) -> list[dict[str, Any]]:
    """The newest runs, newest first."""
    runs = [run for trace in traces if (run := build_run(trace, names)) is not None]
    runs.sort(key=lambda run: run["t"], reverse=True)
    return runs[:MAX_RUNS]


# ── on a real Home Assistant ──────────────────────────────────────────


async def async_automation_runs(hass: Any, entity_id: Any, user_id: str | None) -> dict[str, Any]:
    """The ``automation_runs`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ

    if not isinstance(entity_id, str) or not entity_id.startswith("automation."):
        raise HouseError("invalid", "entity_id must be an automation")
    user = None
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise HouseError("not_permitted", "no such user")

    is_all = user is None or getattr(user, "is_admin", False) is True

    def may_read(target: str) -> bool:
        return is_all or bool(user.permissions.check_entity(target, POLICY_READ))

    state = hass.states.get(entity_id)
    if not may_read(entity_id):
        raise HouseError("not_permitted", "this user may not see this automation")
    if state is None:
        raise HouseError("not_found", "no such automation")

    reply: dict[str, Any] = {"runs": []}
    last = state.attributes.get("last_triggered")
    last = last.timestamp() if isinstance(last, datetime) else _when(last)
    if last is not None:
        reply["last_triggered"] = round(last, 3)
    item_id = state.attributes.get("id")
    if item_id:
        traces, runs_by_context = await _async_traces(hass, f"automation.{item_id}")
        reply["runs"] = build_runs(traces, _names(hass, may_read, runs_by_context, is_all))
    return reply


async def _async_traces(hass: Any, key: str) -> tuple[list[Mapping[str, Any]], dict[str, str]]:
    """The traces of one automation, and which automation or script each
    context with a trace belongs to (``automation.<its id>``)."""
    try:
        from homeassistant.components.trace.util import async_get_trace, async_list_contexts, async_list_traces
    except ImportError:
        return [], {}
    try:
        listed = await async_list_traces(hass, "automation", key)
        contexts = {
            context_id: f"{run['domain']}.{run['item_id']}"
            for context_id, run in (await async_list_contexts(hass, None)).items()
        }
    except KeyError:
        # The trace integration is not set up.
        return [], {}
    runs = [run for run in listed if not run.get("not_triggered")]
    runs.sort(key=lambda run: _when(_map(run.get("timestamp")).get("start")) or 0, reverse=True)
    traces = []
    for run in runs[:MAX_RUNS]:
        try:
            traces.append(await async_get_trace(hass, key, run["run_id"]))
        except KeyError:
            continue  # a newer run took its place just now
    return traces, contexts


def _names(hass: Any, may_read: Callable[[str], bool], runs_by_context: Mapping[str, str], is_all: bool) -> Names:
    """``is_all``: this person may read all there is."""
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er
    from homeassistant.util import dt as dt_util

    from .device_lookup import every_device

    areas, devices, entities = ar.async_get(hass), dr.async_get(hass), er.async_get(hass)

    def entity(entity_id: str) -> str | None:
        if not may_read(entity_id):
            return None
        state = hass.states.get(entity_id)
        return _plain(state.attributes.get("friendly_name")) if state is not None else None

    def device_class(entity_id: str) -> str | None:
        state = hass.states.get(entity_id)
        found = state.attributes.get("device_class") if state is not None else None
        return found if isinstance(found, str) else None

    def may_read_all(held: Iterable[str]) -> bool:
        """A room or a device is as private as what is in it."""
        held = list(held)
        return not held or any(map(may_read, held))

    @cache
    def in_areas() -> dict[str, list[str]]:
        """What is in each area, by its own place or its device's."""
        found: dict[str, list[str]] = {}
        for entry in entities.entities.values():
            place = entry.area_id
            if place is None and entry.device_id is not None:
                owner = devices.async_get(entry.device_id)
                place = owner.area_id if owner is not None else None
            if place is not None:
                found.setdefault(place, []).append(entry.entity_id)
        return found

    def may_read_area(area_id: str) -> bool:
        return is_all or may_read_all(in_areas().get(area_id, ()))

    def may_read_device(device_id: str) -> bool:
        return is_all or may_read_all(one.entity_id for one in er.async_entries_for_device(entities, device_id))

    def area(area_id: str) -> str | None:
        found = areas.async_get_area(area_id)
        return found.name if found is not None and may_read_area(area_id) else None

    def area_of(entity_id: str) -> str | None:
        entry = entities.async_get(entity_id)
        if entry is None:
            return None
        found = entry.area_id
        if found is None and entry.device_id is not None:
            owner = devices.async_get(entry.device_id)
            found = owner.area_id if owner is not None else None
        return area(found) if found is not None else None

    def device(device_id: str) -> str | None:
        found = devices.async_get(device_id)
        if found is None:
            return None
        if not may_read_device(device_id):
            return None
        return _plain(found.name_by_user) or _plain(found.name)

    def clock(when: float) -> str:
        local = dt_util.as_local(dt_util.utc_from_timestamp(when))
        return f"{local.hour % 12 or 12}:{local.minute:02d} {'AM' if local.hour < 12 else 'PM'}"

    def run_of(context_id: str) -> str | None:
        key = runs_by_context.get(context_id)
        if key is None:
            return None
        domain, _, item_id = key.partition(".")
        if domain == "automation":
            found = next(
                (state.entity_id for state in hass.states.async_all("automation") if state.attributes.get("id") == item_id),
                None,
            )
        else:
            found = entities.async_get_entity_id(domain, domain, item_id) or key
        return entity(found) if found is not None else None

    @cache
    def private() -> Private:
        things: list[tuple[str | None, Callable[[], bool]]] = [
            (_plain(state.attributes.get("friendly_name")), partial(may_read, state.entity_id))
            for state in hass.states.async_all()
        ]
        things += [(one.name, partial(may_read_area, one.id)) for one in areas.async_list_areas()]
        things += [
            (_plain(one.name_by_user) or _plain(one.name), partial(may_read_device, one.id))
            for one in every_device(devices)
        ]
        return Private(may_read, things)

    return Names(
        entity=entity, device_class=device_class, area_of=area_of, area=area, device=device, clock=clock,
        run_of=run_of, without_private=(lambda text: text) if is_all else (lambda text: private()(text)),
    )
