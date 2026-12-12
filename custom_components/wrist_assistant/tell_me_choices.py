"""Tell me when: the choices a device offers, built from one table.

The app's Tell me tab (app repo ``docs/tell_me_when_plan_2026-12.md``,
sections 3 and 4.1). ``tell_me_presets.json`` beside this file is the table.
It is a byte-identical copy of the app's
``WristAssistantTests/Fixtures/tell-me-when/presets.json``, and that folder's
``cases.json`` is run here and in the app, so both sides read one table the
same way.

Everything here is pure: no Home Assistant imports, no clock, no I/O except
:func:`load_table`. The engine (``tell_me_when.py``) hands in plain entity
snapshots, ``{"entity_id", "state", "attributes"}`` with an optional
``"unit"`` (the system temperature unit, which a climate or water heater
entity does not carry itself), and gets plain dicts back.

The table, beyond what the plan's section 3.2 says:

* A preset may say ``"offline": false`` when its own choices already say
  offline (a connectivity sensor), so the general "Goes offline" is not added
  beside them.
* ``battery`` and ``offline`` at the top level are the two choices any tile
  may get after its own: "Battery under 15%" on a sibling battery sensor and
  "Goes offline".
* A number given per unit is a map from unit to number; the key ``"*"``
  stands for any unit. A choice whose number has no entry for the watched
  entity's unit is left out, so nothing is ever compared in the wrong unit.
  The same holds for any map inside ``params`` (hysteresis, ``run_above``,
  ``idle_below``).
* ``value`` may also be ``{"from_current": "plus10" | "minus10"}``: the
  current reading moved by a tenth of itself (1 when it reads 0), rounded to
  two significant digits and then to the adjust step.
* ``adjust`` is ``{"min", "max", "step"}``, a map of those per unit,
  ``{"from_current": true}`` (half to twice the current reading, step one
  unit of the second significant digit) or ``{"from_attributes": {"min":
  NAME, "max": NAME, "step": NAME or number}}`` (an input number's own range,
  falling back to the current-reading rule when an attribute is missing).
* ``unit`` on a choice is a fixed unit (a humidifier's ``%``), and
  ``unit_attribute`` names the attribute holding it (a weather entity's
  ``temperature_unit``). Otherwise the unit is the watched entity's
  ``unit``, else its ``unit_of_measurement``.
* Only domains that some preset names are offered. A domain in
  ``skip_domains`` or one no preset names gets no choices at all.
"""

from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Any

# The caps of the plan's section 2 and 4.4. ``tell_me_presets.json`` holds
# the same numbers under ``limits``, and the test holds them equal.
PER_USER = 50
PER_HOME = 300
PER_TILE = 6
MAX_CHOICES = 4
MIN_GAP_S = 60
USER_PER_HOUR = 30
HOME_PER_HOUR = 120
MAX_FOR_S = 86400
MAX_WORDS = 80

KINDS = (
    "state",
    "above",
    "below",
    "finished",
    "changed",
    "bus_event",
    "reaches_target",
    "offline",
)
LEVELS = ("active", "time-sensitive")
REPEATS = ("once", "every")
WATCHES = ("self", "related_battery", "related_power")
ACTION_TARGETS = ("self", "related_valve", "related_cover")
RELATED = ("battery", "power", "valve", "cover")

# Each kind's params, with the default of every key, so a resolved choice
# always carries the full set.
_PARAM_DEFAULTS: dict[str, dict[str, Any]] = {
    "state": {"to": None, "from": None, "attribute": None},
    "above": {"attribute": None, "hysteresis": 0},
    "below": {"attribute": None, "hysteresis": 0},
    "finished": {"attribute": None, "run_above": None, "run_for_s": 0, "idle_below": None},
    "changed": {"attribute": None, "rises": False, "event_types": None},
    "bus_event": {"event_type": None},
    # The engine reads the current and target temperatures by their own
    # names; ``attribute`` only says where the words' {now} comes from.
    "reaches_target": {"attribute": None},
    "offline": {},
}

# States that are never a reading.
NO_READING = ("unknown", "unavailable", "", None)

_WORD = re.compile(r"\{([a-z_]+)\}")


class ChoiceError(Exception):
    """A device asked for a choice or value the table does not offer.

    ``code`` is ``no_choice`` or ``invalid``, as the ops answer it.
    """

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def load_table(path: str | Path) -> dict[str, Any]:
    """Read the preset table. Blocking: call it in the executor."""
    with open(path, encoding="utf-8") as handle:
        table = json.load(handle)
    if not isinstance(table, dict) or table.get("version") != 1:
        raise ValueError("tell me when: unknown preset table version")
    return table


# ---------------------------------------------------------------------------
# Numbers and words


def reading(value: Any) -> float | None:
    """A finite number read from a state or attribute, else None.

    Bools are never numbers here, though Python counts them as ints.
    """
    if isinstance(value, bool) or value is None:
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if math.isfinite(number) else None


def _tidy(number: float) -> float | int:
    """A float without float noise, and an int when it is whole."""
    rounded = round(number, 9)
    if rounded == int(rounded):
        return int(rounded)
    return rounded


def _round_sig(number: float, digits: int = 2) -> float:
    if number == 0:
        return 0.0
    return round(number, digits - 1 - math.floor(math.log10(abs(number))))


def _sig_step(number: float) -> float | int:
    """One unit of the second significant digit: 1 for 21.3, 100 for 1234."""
    if number == 0:
        return 1
    return _tidy(10 ** (math.floor(math.log10(abs(number))) - 1))


def _snap(number: float, step: float, base: float = 0.0) -> float:
    if not step:
        return number
    return base + round((number - base) / step) * step


def format_for(seconds: Any) -> str:
    """A length of time in words: "45 s", "10 min", "1 hr", "1 hr 30 min"."""
    total = int(reading(seconds) or 0)
    total = max(total, 0)
    if total < 60:
        return f"{total} s"
    hours, rest = divmod(total, 3600)
    minutes, secs = divmod(rest, 60)
    parts = []
    if hours:
        parts.append(f"{hours} hr")
    if minutes:
        parts.append(f"{minutes} min")
    if secs and not hours:
        parts.append(f"{secs} s")
    return " ".join(parts)


def format_number(number: float) -> str:
    """A number as the alerts write it: no trailing zeros, no grouping."""
    tidy = _tidy(number)
    if isinstance(tidy, int):
        return str(tidy)
    return f"{tidy:.6f}".rstrip("0").rstrip(".")


def format_state(value: Any) -> str:
    """A state word or option for people: "armed_away" reads "Armed away"."""
    if value is None:
        return ""
    words = str(value).replace("_", " ").strip()
    if not words:
        return ""
    return words[0].upper() + words[1:]


def format_value(value: Any, unit: str | None) -> str:
    """A value with its unit: "-10°", "15%", "1000 W", "35 ppm".

    Degrees drop their letter, as on the tiles. A string (an option of a
    ``becomes`` choice) reads as :func:`format_state` does.
    """
    number = reading(value)
    if number is None:
        return format_state(value) if isinstance(value, str) else ""
    text = format_number(number)
    if not unit:
        return text
    if unit in ("°C", "°F", "°"):
        return f"{text}°"
    if unit == "%":
        return f"{text}%"
    return f"{text} {unit}"


def fill_words(template: str | None, words: dict[str, Any] | None) -> str:
    """Put the words into a template's ``{name}`` style holes.

    A hole with no word is left empty, and the spaces it leaves are closed,
    so a calendar with no message says nothing rather than ``{message}``.
    """
    if not template:
        return ""
    words = words or {}

    def _put(match: re.Match[str]) -> str:
        word = words.get(match.group(1))
        return "" if word is None else str(word)

    text = _WORD.sub(_put, template)
    return re.sub(r"\s{2,}", " ", text).strip()


def friendly_name(entity: dict[str, Any] | None) -> str:
    """The entity's friendly name, else its object id in words."""
    if not entity:
        return ""
    name = (entity.get("attributes") or {}).get("friendly_name")
    if isinstance(name, str) and name.strip():
        return name.strip()
    object_id = str(entity.get("entity_id") or "").partition(".")[2]
    return format_state(object_id)


# ---------------------------------------------------------------------------
# Matching


def domain_of(entity_id: str | None) -> str:
    return str(entity_id or "").partition(".")[0]


def offers(table: dict[str, Any], domain: str) -> bool:
    """Whether a tile of this domain gets a Tell me tab at all."""
    if not domain or domain in table.get("skip_domains", ()):
        return False
    return any(
        (preset.get("match") or {}).get("domain") == domain
        for preset in table.get("presets", ())
    )


def unit_of(entity: dict[str, Any] | None) -> str | None:
    if not entity:
        return None
    unit = entity.get("unit")
    if isinstance(unit, str) and unit:
        return unit
    unit = (entity.get("attributes") or {}).get("unit_of_measurement")
    return unit if isinstance(unit, str) and unit else None


def _matches(match: dict[str, Any], entity: dict[str, Any]) -> bool:
    attributes = entity.get("attributes") or {}
    if match.get("domain") != domain_of(entity.get("entity_id")):
        return False
    if "device_class" in match:
        device_class = attributes.get("device_class")
        if device_class not in match["device_class"]:
            return False
    number = reading(entity.get("state"))
    if "numeric" in match and (number is not None) != bool(match["numeric"]):
        return False
    unit = unit_of(entity)
    if "unit" in match and unit not in match["unit"]:
        return False
    if "current_below" in match:
        limit = match["current_below"].get(unit) if unit else None
        if limit is None or number is None or not number < limit:
            return False
    return not (
        "has_attribute" in match and attributes.get(match["has_attribute"]) in (None, "", [])
    )


def preset_for(table: dict[str, Any], entity: dict[str, Any]) -> dict[str, Any] | None:
    """The first preset whose match holds, else None."""
    for preset in table.get("presets", ()):
        if _matches(preset.get("match") or {}, entity):
            return preset
    return None


# ---------------------------------------------------------------------------
# Resolving one choice


class _Skip(Exception):
    """The choice cannot be offered for this entity (no unit, no reading)."""


def _per_unit(spec: Any, unit: str | None) -> Any:
    """A number or map given per unit, read for this unit, else ``_Skip``."""
    if not isinstance(spec, dict):
        return spec
    if unit is not None and unit in spec:
        return spec[unit]
    if "*" in spec:
        return spec["*"]
    raise _Skip


def _base_reading(spec: dict[str, Any], watched: dict[str, Any]) -> float | None:
    attribute = (spec.get("params") or {}).get("attribute")
    if attribute:
        return reading((watched.get("attributes") or {}).get(attribute))
    return reading(watched.get("state"))


def _current_range(current: float, least_step: float | None = None) -> dict[str, Any]:
    step = max(_sig_step(current), least_step or 0)
    if current == 0:
        return {"min": _tidy(-10 * step), "max": _tidy(10 * step), "step": _tidy(step)}
    low, high = sorted((current * 0.5, current * 2))
    return {
        "min": _tidy(math.floor(low / step) * step),
        "max": _tidy(math.ceil(high / step) * step),
        "step": _tidy(step),
    }


def _resolve_adjust(
    spec: Any, unit: str | None, watched: dict[str, Any], current: float | None
) -> dict[str, Any] | None:
    if spec is None:
        return None
    if isinstance(spec, dict) and spec.get("from_attributes"):
        names = spec["from_attributes"]
        attributes = watched.get("attributes") or {}

        def _read(key: str) -> float | None:
            name = names.get(key)
            if isinstance(name, (int, float)) and not isinstance(name, bool):
                return float(name)
            return reading(attributes.get(name)) if name else None

        low, high, step = _read("min"), _read("max"), _read("step")
        if low is not None and high is not None and low < high:
            return {"min": _tidy(low), "max": _tidy(high), "step": _tidy(step if step and step > 0 else 1)}
        if current is None:
            raise _Skip
        # No range of its own (a counter with no limits): the current-reading
        # rule, never finer than the entity's own step.
        return _current_range(current, step if step and step > 0 else None)
    if isinstance(spec, dict) and spec.get("from_current"):
        if current is None:
            raise _Skip
        return _current_range(current)
    if isinstance(spec, dict) and "min" not in spec:
        spec = _per_unit(spec, unit)
    return {"min": _tidy(spec["min"]), "max": _tidy(spec["max"]), "step": _tidy(spec["step"])}


def _resolve_value(
    spec: Any, unit: str | None, current: float | None, adjust: dict[str, Any] | None
) -> float | int | None:
    if spec is None:
        return None
    if isinstance(spec, dict) and "from_current" in spec:
        if current is None:
            raise _Skip
        rises = spec["from_current"] == "plus10"
        move = abs(current) * 0.1 or 1
        number = _round_sig(current + move if rises else current - move)
        if adjust:
            step = adjust["step"]
            number = _snap(number, step)
            # A coarse step can round back onto the reading; keep one step away,
            # so "Above" is above now and "Below" below.
            if rises and number <= current:
                number = (math.floor(current / step) + 1) * step
            elif not rises and number >= current:
                number = (math.ceil(current / step) - 1) * step
            number = min(max(number, adjust["min"]), adjust["max"])
        return _tidy(number)
    number = _per_unit(spec, unit)
    return _tidy(float(number))


def _resolve_params(kind: str, raw: dict[str, Any] | None, unit: str | None) -> dict[str, Any]:
    params = dict(_PARAM_DEFAULTS[kind])
    for key, value in (raw or {}).items():
        params[key] = _tidy(_per_unit(value, unit)) if isinstance(value, dict) else value
    for key in ("hysteresis", "run_above", "idle_below"):
        if isinstance(params.get(key), (int, float)) and not isinstance(params[key], bool):
            params[key] = _tidy(params[key])
    return params


def _next_option(options: list[Any], state: Any) -> Any:
    if state in options:
        return options[(options.index(state) + 1) % len(options)]
    return options[0]


def _action(
    table: dict[str, Any],
    spec: dict[str, Any],
    entity: dict[str, Any],
    related: dict[str, Any],
) -> tuple[str | None, str | None, str | None]:
    key = spec.get("action")
    if not key:
        return None, None, None
    action = (table.get("actions") or {}).get(key)
    if not action:
        return None, None, None
    target = spec.get("action_target") or "self"
    target_entity = entity if target == "self" else related.get(target.removeprefix("related_"))
    if not target_entity or target_entity.get("state") is None:
        return None, None, None
    target_id = target_entity.get("entity_id")
    if domain_of(target_id) not in action.get("domains", ()):
        return None, None, None
    label = fill_words(action.get("label"), {"action_name": friendly_name(target_entity)})
    return key, target_id, label


def _resolve(
    table: dict[str, Any],
    spec: dict[str, Any],
    entity: dict[str, Any],
    related: dict[str, Any],
    value: Any = None,
) -> dict[str, Any]:
    """One choice of the table made concrete for this entity, else ``_Skip``.

    ``value``, when given, replaces the default value; the caller checked it.
    """
    watch = spec.get("watch") or "self"
    watched = entity if watch == "self" else related.get(watch.removeprefix("related_"))
    if not watched or watched.get("state") is None:
        raise _Skip
    attributes = watched.get("attributes") or {}
    if spec.get("unit"):
        unit = spec["unit"]
    elif spec.get("unit_attribute"):
        unit = attributes.get(spec["unit_attribute"])
        unit = unit if isinstance(unit, str) and unit else None
    else:
        unit = unit_of(watched)
    kind = spec["kind"]
    params = _resolve_params(kind, spec.get("params"), unit)
    current = _base_reading(spec, watched)

    options = None
    if spec.get("options_from"):
        raw = attributes.get(spec["options_from"])
        if not isinstance(raw, list) or not raw:
            raise _Skip
        options = [str(option) for option in raw]
        chosen = value if value is not None else _next_option(options, watched.get("state"))
        params["to"] = [chosen]
        adjust = None
        resolved_value: Any = chosen
        unit = None
    else:
        adjust = _resolve_adjust(spec.get("adjust"), unit, watched, current)
        if kind == "finished":
            resolved_value = params.get("idle_below")
        else:
            resolved_value = _resolve_value(spec.get("value"), unit, current, adjust)
        if value is not None:
            resolved_value = _tidy(float(value))
    if kind in ("above", "below") and resolved_value is None:
        raise _Skip

    words = {"value": format_value(resolved_value, unit), "name": friendly_name(entity)}
    action, action_entity, action_label = _action(table, spec, entity, related)
    return {
        "id": spec["id"],
        "kind": kind,
        "params": params,
        "for_s": int(spec.get("for_s") or 0),
        "cooldown_s": int(spec.get("cooldown_s") or 0),
        "repeat": spec["repeat"],
        "level": spec["level"],
        "label": fill_words(spec["label"], words),
        "short": fill_words(spec["short"], words),
        "short_detail": fill_words(spec["short_detail"], words),
        "title": spec["title"],
        "body": spec["body"],
        "value": resolved_value,
        "unit": unit if resolved_value is not None else None,
        "adjust": adjust,
        "options": options,
        "watch": watched.get("entity_id"),
        "action": action,
        "action_entity": action_entity,
        "action_label": action_label,
    }


# ---------------------------------------------------------------------------
# The list


def _specs(table: dict[str, Any], entity: dict[str, Any]) -> list[dict[str, Any]]:
    """The choice specs for this entity, in order, before resolving and cutting."""
    domain = domain_of(entity.get("entity_id"))
    if not offers(table, domain):
        return []
    preset = preset_for(table, entity) or {}
    specs = list(preset.get("choices") or [])
    device_class = (entity.get("attributes") or {}).get("device_class")
    battery = table.get("battery")
    if battery and device_class != "battery":
        specs.append(battery)
    offline = table.get("offline")
    if offline and preset.get("offline", True):
        specs.append({**offline, "_room_only": True})
    return specs


def build_choices(
    table: dict[str, Any],
    entity: dict[str, Any],
    related: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """Every choice that fits this entity, at most ``max_choices``.

    ``related`` maps ``battery``, ``power``, ``valve`` and ``cover`` to a
    snapshot of that sibling, or None; the engine fills only those the user
    may read. A choice that watches or acts on a sibling that is not there is
    left out, or keeps no button.
    """
    related = {key: value for key, value in (related or {}).items() if value}
    limit = int((table.get("limits") or {}).get("max_choices", MAX_CHOICES))
    choices: list[dict[str, Any]] = []
    for spec in _specs(table, entity):
        if spec.get("_room_only") and len(choices) >= limit:
            continue
        try:
            choices.append(_resolve(table, spec, entity, related))
        except _Skip:
            continue
    return choices[:limit]


def choice_with_value(
    table: dict[str, Any],
    entity: dict[str, Any],
    related: dict[str, Any] | None,
    choice_id: str,
    value: Any = None,
) -> dict[str, Any]:
    """The choice a subscribe asked for, with the device's value checked.

    Raises :class:`ChoiceError` ``no_choice`` when the choice is not offered
    for this entity now, ``invalid`` for a value it does not take. A number
    must be finite, not a bool, inside the choice's ``adjust``, and is
    rounded to its step. A ``becomes`` choice takes one of its options. A
    choice with neither takes no value, or its own.
    """
    found = next(
        (choice for choice in build_choices(table, entity, related) if choice["id"] == choice_id),
        None,
    )
    if found is None:
        raise ChoiceError("no_choice", "That alert does not fit this device now.")
    if value is None or value == found["value"]:
        return found
    if found["options"] is not None:
        if not isinstance(value, str) or value not in found["options"]:
            raise ChoiceError("invalid", "Pick one of the device's options.")
        picked: Any = value
    else:
        adjust = found["adjust"]
        number = reading(value) if not isinstance(value, str) else None
        if adjust is None or number is None:
            raise ChoiceError("invalid", "That value is not allowed.")
        slack = adjust["step"] * 1e-6
        if not adjust["min"] - slack <= number <= adjust["max"] + slack:
            raise ChoiceError("invalid", "That value is out of range.")
        picked = _snap(number, adjust["step"], adjust["min"])
        picked = _tidy(min(max(picked, adjust["min"]), adjust["max"]))
    related = {key: snap for key, snap in (related or {}).items() if snap}
    spec = next(spec for spec in _specs(table, entity) if spec["id"] == choice_id)
    return _resolve(table, spec, entity, related, value=picked)


def choice_view(choice: dict[str, Any]) -> dict[str, Any]:
    """What ``alert_choices`` sends for one choice: the words, the mode, and
    the value, unit and range or options when it has them."""
    view = {
        key: choice[key]
        for key in ("id", "kind", "label", "short", "short_detail", "repeat", "level", "action_label")
    }
    if choice["value"] is not None:
        view["value"] = choice["value"]
        view["unit"] = choice["unit"]
    if choice["adjust"] is not None:
        view["adjust"] = choice["adjust"]
    if choice["options"] is not None:
        view["options"] = choice["options"]
    return view


def word_vars(
    choice: dict[str, Any],
    tile: dict[str, Any],
    watched: dict[str, Any] | None = None,
    action_entity: dict[str, Any] | None = None,
) -> dict[str, str]:
    """The words a push's title and body are filled with, from live states.

    ``choice`` is a resolved choice or a rule (both carry ``for_s``,
    ``value``, ``unit`` and ``params``). ``watched`` is the entity the rule
    watches when it is not the tile.
    """
    watched = watched or tile
    params = choice.get("params") or {}
    attribute = params.get("attribute")
    attributes = watched.get("attributes") or {}
    raw = attributes.get(attribute) if attribute else watched.get("state")
    number = reading(raw)
    if number is not None:
        now = format_value(number, choice.get("unit") or unit_of(watched))
    else:
        now = format_state(raw)
    message = (tile.get("attributes") or {}).get("message")
    return {
        "name": friendly_name(tile),
        "for": format_for(choice.get("for_s") or 0),
        "value": format_value(choice.get("value"), choice.get("unit")),
        "now": now,
        "state": format_state(tile.get("state")),
        "message": message if isinstance(message, str) else "",
        "related": friendly_name(watched) if watched is not tile else "",
        "action_name": friendly_name(action_entity) if action_entity else "",
    }
