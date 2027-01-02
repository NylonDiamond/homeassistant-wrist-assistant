"""What of a thing can be put back, and how (``put_back.py``).

Pure, tested without Home Assistant. A thing is a small dict of values:

- a light: ``on``, ``brightness`` (0 to 255), ``color`` (``[argument, value]``
  of ``light.turn_on``) and ``effect``;
- a switch, an input boolean: ``on``; a humidifier also ``humidity``, ``mode``;
- a fan: ``on``, ``percentage``, ``preset_mode``, ``oscillating``, ``direction``;
- a cover: ``open``, ``position``, ``tilt``;
- a climate: ``mode``, ``temperature``, ``low``, ``high``, ``fan_mode``,
  ``preset_mode``, ``swing_mode``, ``humidity``;
- a media player: ``on``, ``volume``, ``muted``. What it plays is not kept;
- a lock: ``locked``.

Only what the thing says now is in it, so an off light is ``{"on": False}``.
"""

from __future__ import annotations

from collections.abc import Callable, Collection, Iterable, Mapping
from typing import Any

from .unattended import SHADE_CLASSES

DOMAINS = frozenset(
    {"light", "switch", "input_boolean", "humidifier", "fan", "cover", "climate", "media_player", "lock"}
)
NOT_THERE = frozenset({"unavailable", "unknown"})
MEDIA_OFF = frozenset({"off", "standby"})

# How far two numbers may sit apart and still be the same: a lamp set to 102
# may say 101, and a shade stops a little off.
_SLACK = {
    "brightness": 4, "position": 4, "tilt": 6, "volume": 0.02, "temperature": 0.3, "low": 0.3, "high": 0.3,
    "percentage": 4, "humidity": 1,
}
_COLOR_SLACK = {
    "color_temp_kelvin": 80, "hs_color": 4, "rgb_color": 8, "rgbw_color": 8, "rgbww_color": 8, "xy_color": 0.02, "white": 4,
}
_COLOR_OF_MODE = {
    "color_temp": "color_temp_kelvin", "hs": "hs_color", "rgb": "rgb_color", "rgbw": "rgbw_color", "rgbww": "rgbww_color",
    "xy": "xy_color",
}

# Entity feature bits, so this file needs no import to be tested.
_COVER_SET_POSITION, _COVER_SET_TILT = 4, 128
_MEDIA_VOLUME, _MEDIA_MUTE, _MEDIA_ON, _MEDIA_OFF_BIT = 4, 8, 128, 256

Values = dict[str, Any]
Call = tuple[str, str, dict[str, Any]]


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def _number(raw: Any) -> float | None:
    return raw if isinstance(raw, (int, float)) and not isinstance(raw, bool) else None


def _features(attributes: Mapping[str, Any]) -> int:
    raw = attributes.get("supported_features", 0)
    return int(raw) if isinstance(raw, int) else 0


def _take(out: Values, attributes: Mapping[str, Any], names: Mapping[str, str]) -> None:
    for key, name in names.items():
        if (raw := attributes.get(name)) is not None:
            out[key] = raw


def values_of(entity_id: str, state: str | None, attributes: Mapping[str, Any]) -> Values | None:
    """The thing's values now, or None when it cannot be told or put back."""
    domain = domain_of(entity_id)
    if domain not in DOMAINS or state is None or state in NOT_THERE:
        return None
    if domain == "lock":
        if state in ("locked", "locking"):
            return {"locked": True}
        return {"locked": False} if state in ("unlocked", "unlocking", "open", "opening") else None
    out: Values = {}
    if domain == "cover":
        out["open"] = state not in ("closed", "closing")
        for key, name in (("position", "current_position"), ("tilt", "current_tilt_position")):
            if (number := _number(attributes.get(name))) is not None:
                out[key] = number
        return out
    if domain == "climate":
        out["mode"] = state
        if state != "off":
            _take(out, attributes, {
                "temperature": "temperature", "low": "target_temp_low", "high": "target_temp_high", "humidity": "humidity",
                "fan_mode": "fan_mode", "preset_mode": "preset_mode", "swing_mode": "swing_mode",
            })
        return out
    if domain == "media_player":
        out["on"] = state not in MEDIA_OFF
        if out["on"]:
            _take(out, attributes, {"volume": "volume_level", "muted": "is_volume_muted"})
        return out
    out["on"] = state == "on"
    if not out["on"]:
        return out
    if domain == "light":
        _take(out, attributes, {"brightness": "brightness"})
        effect = attributes.get("effect")
        if isinstance(effect, str) and effect.lower() not in ("off", "none", ""):
            out["effect"] = effect
        mode = str(getattr(attributes.get("color_mode"), "value", attributes.get("color_mode")))
        if mode == "white" and "brightness" in out:
            out["color"] = ["white", out["brightness"]]
        elif (name := _COLOR_OF_MODE.get(mode)) is not None and (raw := attributes.get(name)) is not None:
            out["color"] = [name, list(raw) if isinstance(raw, (list, tuple)) else raw]
    elif domain == "fan":
        _take(out, attributes, {
            "percentage": "percentage", "preset_mode": "preset_mode", "oscillating": "oscillating", "direction": "direction",
        })
    elif domain == "humidifier":
        _take(out, attributes, {"humidity": "humidity", "mode": "mode"})
    return out


def main_of(values: Mapping[str, Any]) -> Any:
    """On or off, open or closed, locked or not, or the mode."""
    for key in ("on", "open", "locked", "mode"):
        if key in values:
            return values[key]
    return None


def _near(a: Any, b: Any, slack: float) -> bool:
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return len(a) == len(b) and all(_near(x, y, slack) for x, y in zip(a, b, strict=True))
    one, two = _number(a), _number(b)
    return a == b if one is None or two is None else abs(one - two) <= slack


def _same(key: str, a: Any, b: Any) -> bool:
    if key == "color":
        if not a or not b or a[0] != b[0]:
            return False
        if a[0] == "hs_color":
            # A hue goes round, and a color with no strength has none.
            turn = abs(a[1][0] - b[1][0]) % 360
            strong = min(a[1][1], b[1][1]) > 5
            return _near(a[1][1], b[1][1], 4) and (not strong or min(turn, 360 - turn) <= 4)
        return _near(a[1], b[1], _COLOR_SLACK.get(a[0], 0))
    return _near(a, b, _SLACK.get(key, 0))


def differs(was: Mapping[str, Any], now: Mapping[str, Any]) -> set[str]:
    """The values of ``was`` that are not so now. A thing that is off now has
    no brightness to compare: ``on`` says it all."""
    return {
        key for key, value in was.items()
        if key in now and not _same(key, value, now[key])
    } | ({"effect"} if was.get("on") and now.get("on") and ("effect" in was) != ("effect" in now) else set())


def opens(calls: Iterable[Call], now: Mapping[str, Any]) -> bool:
    """Whether one of the calls unlocks, or opens further than it is now. Read
    from the calls themselves, so nothing opens that was not asked about."""
    for _, service, data in calls:
        if service in ("unlock", "open", "open_cover"):
            return True
        if service == "set_cover_position":
            at = _number(now.get("position"))
            if at is None or not now.get("open") or data["position"] > at:
                return True
    return False


def door_kind(entity_id: str, device_class: Any) -> str | None:
    """What it is to one who opens it: ``lock``, ``garage``, ``door``, or None
    for a shade. A cover that does not say what it is may be a way in."""
    domain = domain_of(entity_id)
    if domain == "lock":
        return "lock"
    if domain != "cover":
        return None
    text = str(device_class or "").lower()
    return None if text in SHADE_CLASSES else "garage" if text == "garage" else "door"


def calls_back(
    entity_id: str, was: Mapping[str, Any], keys: Collection[str], now: Mapping[str, Any], attributes: Mapping[str, Any]
) -> list[Call]:
    """The service calls, in order, that put ``keys`` back to ``was`` from ``now``."""
    if not keys:
        return []
    domain, features = domain_of(entity_id), _features(attributes)
    calls: list[Call] = []

    def call(service: str, **data: Any) -> None:
        calls.append((domain, service, {"entity_id": entity_id, **data}))

    if domain == "lock":
        call("lock" if was["locked"] else "unlock")
        return calls
    if domain == "cover":
        if {"open", "position"} & set(keys):
            position = was.get("position")
            if not was.get("open") or position == 0:
                call("close_cover")
            elif position is not None and features & _COVER_SET_POSITION:
                call("set_cover_position", position=round(position))
            elif not now.get("open"):
                call("open_cover")
        if "tilt" in keys and features & _COVER_SET_TILT:
            call("set_cover_tilt_position", tilt_position=round(was["tilt"]))
        return calls
    if domain == "climate":
        # From one mode to another everything may have moved with it.
        every = "mode" in keys
        if every:
            call("set_hvac_mode", hvac_mode=was["mode"])
            if was["mode"] == "off":
                return calls
        preset = was.get("preset_mode")
        if preset is not None and ("preset_mode" in keys or every):
            call("set_preset_mode", preset_mode=preset)
        held = preset is not None and str(preset).lower() not in ("none", "manual") and "preset_mode" in keys
        if not held:
            if was.get("low") is not None and was.get("high") is not None:
                if every or {"low", "high"} & set(keys):
                    call("set_temperature", target_temp_low=was["low"], target_temp_high=was["high"])
            elif was.get("temperature") is not None and (every or {"temperature", "preset_mode"} & set(keys)):
                call("set_temperature", temperature=was["temperature"])
        for key, service in (("fan_mode", "set_fan_mode"), ("swing_mode", "set_swing_mode"), ("humidity", "set_humidity")):
            if key in keys:
                call(service, **{key: was[key]})
        return calls
    if domain == "media_player":
        if "on" in keys:
            if was["on"] and features & _MEDIA_ON:
                call("turn_on")
            elif not was["on"] and features & _MEDIA_OFF_BIT:
                call("turn_off")
            return calls
        if "volume" in keys and features & _MEDIA_VOLUME:
            call("volume_set", volume_level=was["volume"])
        if "muted" in keys and features & _MEDIA_MUTE:
            call("volume_mute", is_volume_muted=bool(was["muted"]))
        return calls
    if was.get("on") is False:
        call("turn_off")
        return calls
    every = "on" in keys
    if domain == "light":
        data: dict[str, Any] = {}
        if was.get("brightness") is not None and (every or "brightness" in keys):
            data["brightness"] = max(1, round(was["brightness"]))
        if every or {"color", "effect"} & set(keys):
            if "effect" in was:
                data["effect"] = was["effect"]
            elif "color" in was:
                data[was["color"][0]] = was["color"][1]
                if was["color"][0] == "white":
                    # It is the brightness, and the two may not go together.
                    data.pop("brightness", None)
        call("turn_on", **data)
        return calls
    if every:
        call("turn_on")
    if domain == "fan":
        if was.get("preset_mode") and (every or "preset_mode" in keys):
            call("set_preset_mode", preset_mode=was["preset_mode"])
        elif was.get("percentage") and (every or {"percentage", "preset_mode"} & set(keys)):
            call("set_percentage", percentage=round(was["percentage"]))
        if "oscillating" in keys:
            call("oscillate", oscillating=bool(was["oscillating"]))
        if "direction" in keys:
            call("set_direction", direction=was["direction"])
    elif domain == "humidifier":
        if "mode" in keys:
            call("set_mode", mode=was["mode"])
        if "humidity" in keys:
            call("set_humidity", humidity=round(was["humidity"]))
    return calls


def _degrees(raw: Any) -> str:
    number = _number(raw)
    return "" if number is None else f"{number:g}°"


def words_of(entity_id: str, values: Mapping[str, Any] | None, keys: Collection[str]) -> str:
    """The values in a word or two, as a toast says them: "40%", "Locked"."""
    if values is None:
        return ""
    domain = domain_of(entity_id)
    if domain == "lock":
        return "Locked" if values.get("locked") else "Unlocked"
    if domain == "cover":
        if "tilt" in keys and not {"open", "position"} & set(keys):
            return f"Tilt {round(values.get('tilt', 0))}%"
        position = values.get("position")
        if not values.get("open") or position == 0:
            return "Closed"
        return "Open" if position is None or position >= 97 else f"{round(position)}% Open"
    if domain == "climate":
        mode = str(values.get("mode", "")).replace("_", " ").title()
        if values.get("low") is not None and values.get("high") is not None:
            goal = f"{_degrees(values['low'])} to {_degrees(values['high'])}"
        else:
            goal = _degrees(values.get("temperature"))
        if "mode" in keys or not goal:
            return f"{mode}, {goal}" if goal else mode
        for key, name in (("preset_mode", ""), ("fan_mode", "Fan "), ("swing_mode", "Swing "), ("humidity", "")):
            if key in keys and not {"temperature", "low", "high"} & set(keys):
                raw = values.get(key)
                return f"{round(raw)}%" if key == "humidity" and _number(raw) is not None else (
                    name + str(raw).replace("_", " ").title()
                )
        return goal
    if values.get("on") is False:
        return "Off"
    if domain == "media_player":
        if "on" in keys:
            return "On"
        if "muted" in keys and "volume" not in keys:
            return "Muted" if values.get("muted") else "Sound On"
        volume = _number(values.get("volume"))
        return "On" if volume is None else f"Volume {round(volume * 100)}%"
    if domain == "light":
        if not {"on", "brightness"} & set(keys) and {"color", "effect"} & set(keys):
            return "Color"
        level = _number(values.get("brightness"))
        return "On" if level is None else f"{max(1, round(level / 255 * 100))}%"
    if domain == "fan":
        level = _number(values.get("percentage"))
        return "On" if not level else f"{round(level)}%"
    return "On"


# ── what a call means ─────────────────────────────────────────────────

_MEDIA_NOTED = frozenset({"turn_on", "turn_off", "toggle", "volume_set", "volume_up", "volume_down", "volume_mute"})
_MEDIA_ASKS = frozenset({"browse_media", "search_media"})
# Changes that nothing takes back. The last change is then one of these, and
# an older one must not be shown as the last.
_NO_WAY_BACK = frozenset(
    {
        "script", "automation", "button", "input_button", "vacuum", "valve", "siren", "alarm_control_panel", "remote",
        "water_heater", "lawn_mower", "select", "input_select", "number", "input_number", "timer", "counter",
    }
)
_RUNS = frozenset({"script", "automation"})
# What these do changes nothing in the home, or only tells somebody something.
_TELLING = frozenset(
    {
        "notify", "tts", "persistent_notification", "assist_satellite", "logbook", "system_log", "logger", "recorder",
        "todo", "shopping_list", "calendar", "weather", "conversation", "homeassistant", "group", "backup", "update",
        "camera", "image", "history", "person", "zone", "frontend", "wrist_assistant",
    }
)
# An integration's own action that only reads.
_READS = ("get_", "search", "browse", "list_", "refresh", "update_entity")
_STOPS = frozenset({"stop_cover", "stop_cover_tilt"})
_GOALS: dict[tuple[str, str], Any] = {
    ("lock", "lock"): True, ("lock", "unlock"): False, ("lock", "open"): False,
    ("cover", "open_cover"): True, ("cover", "close_cover"): False,
}


def kind_of(domain: str, service: str) -> str | None:
    """What a service call is: ``note`` (its things are noted), ``scene``,
    ``any`` (on or off for things of any kind),
    ``run`` (a script or an automation: what it does is not noted),
    ``blank`` (it changes something nothing takes back, as an integration's own
    action may), ``stop`` (a cover stands still where it is) or None (it changes
    nothing here)."""
    if service == "reload":
        return None
    if domain in ("homeassistant", "group"):
        return "any" if service in ("turn_on", "turn_off", "toggle") else None
    if domain == "scene":
        return "scene" if service in ("turn_on", "apply") else None
    if domain in _RUNS:
        return "blank" if domain == "automation" and service != "trigger" else "run"
    if domain in _NO_WAY_BACK:
        return "blank"
    if domain == "cover" and service in _STOPS:
        return "stop"
    if domain == "media_player":
        return "note" if service in _MEDIA_NOTED else None if service in _MEDIA_ASKS else "blank"
    if domain in DOMAINS:
        return "note"
    return None if domain in _TELLING or service.startswith(_READS) else "blank"


def goal_of(domain: str, service: str, data: Mapping[str, Any], was: Mapping[str, Any]) -> Any:
    """Where the call takes the main value (:func:`main_of`), None when it does
    not say."""
    if (domain, service) in _GOALS:
        return _GOALS[domain, service]
    if domain == "cover":
        if service == "set_cover_position" and _number(data.get("position")) is not None:
            return data["position"] > 0
        return not was.get("open") if service == "toggle" else None
    if domain == "climate":
        mode = data.get("hvac_mode")
        return mode if service == "set_hvac_mode" else "off" if service == "turn_off" else None
    if service == "turn_on":
        return True
    if service == "turn_off":
        return False
    return not was.get("on") if service == "toggle" else None


def wanted_of(domain: str, service: str, data: Mapping[str, Any]) -> Values:
    """The values the call asks for, beside on and off. Empty when it only says
    a step or a direction."""
    out: Values = {}

    def take(names: Mapping[str, str]) -> None:
        for name, key in names.items():
            if data.get(name) is not None:
                out[key] = data[name]

    if domain == "light" and service == "turn_on":
        take({"brightness": "brightness", "effect": "effect"})
        if (percent := _number(data.get("brightness_pct"))) is not None:
            out["brightness"] = percent * 2.55
        for name in _COLOR_SLACK:
            if data.get(name) is not None and name != "white":
                raw = data[name]
                out["color"] = [name, list(raw) if isinstance(raw, (list, tuple)) else raw]
    elif domain == "climate":
        take({
            "temperature": "temperature", "target_temp_low": "low", "target_temp_high": "high", "hvac_mode": "mode",
            "fan_mode": "fan_mode", "preset_mode": "preset_mode", "swing_mode": "swing_mode", "humidity": "humidity",
        })
    elif domain == "media_player":
        take({"volume_level": "volume", "is_volume_muted": "muted"})
    elif domain == "cover":
        take({"position": "position", "tilt_position": "tilt"})
    elif domain == "fan":
        take({key: key for key in ("percentage", "preset_mode", "oscillating", "direction")})
    elif domain == "humidifier":
        take({"humidity": "humidity", "mode": "mode"})
    return out


def has_reached(wanted: Mapping[str, Any], values: Mapping[str, Any]) -> bool:
    """Whether the thing says what the call asked for."""
    return bool(wanted) and wanted.keys() <= values.keys() and not any(
        not _same(key, value, values[key]) for key, value in wanted.items()
    )


def changes_nothing(service: str, data: Mapping[str, Any], goal: Any, was: Mapping[str, Any]) -> bool:
    """Whether a plain call asks for what already is: Lock on a locked lock."""
    if goal and was.get("open") and (_number(was.get("position")) or 100) < 97:
        # Open on a cover that is open halfway.
        return False
    only = not set(data) - {"entity_id", "area_id", "device_id", "label_id", "floor_id", "transition", "code"}
    return goal is not None and only and goal == main_of(was) and not service.startswith("set_")


def members_of(entity_id: str, attributes_of: Callable[[str], Mapping[str, Any] | None]) -> list[str]:
    """The things of a group, also those of a group in it, each of its own
    kind; the thing itself when it is no group."""
    out: dict[str, None] = {}
    seen: set[str] = set()

    def add(one: str) -> None:
        if one in seen:
            return
        seen.add(one)
        held = (attributes_of(one) or {}).get("entity_id")
        known: Iterable[str] = [
            each for each in (held if isinstance(held, (list, tuple, set, frozenset)) else ())
            if isinstance(each, str) and domain_of(each) == domain_of(one) and attributes_of(each) is not None
        ]
        for each in known:
            add(each)
        if not known:
            out[one] = None

    add(entity_id)
    return list(out)
