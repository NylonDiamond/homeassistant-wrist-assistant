"""What a timer must never start with nobody there.

A button, a helper button or a script may run at a set time (timed_actions.py,
app repo ``docs/many_more_looks_plan_2026-12.md``), but never one that opens a
door, a gate or water, unlocks, disarms or sounds a siren. :func:`opens` says
whether one may, from:

* its name and id, by the words that keep such a thing off a one touch tile;
* its device: a button of a lock, a siren, an alarm, a valve or a door;
* what the script does, step by step, with the scripts, automations, scenes
  and buttons it starts;
* the automations that name a button, since a press may be what they wait for;
* for a locked iPad alone (``for_guests``, pad_doors.py): a switch or a helper
  switch by its name, not when it is a light's, and by what the automations do
  that hear it change. It asks for a PIN then. A timer does without, as it would
  refuse a good night that somebody planned for a guess about its helper.

A step that cannot be read (its action or its target is a template) counts as
opening when it could be one. Better a refusal too many than an open door.
"""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable, Mapping
from typing import Any

from .live_home import opens as _is_named_so
from .live_tiles import has_word

_MORE_WORDS = (
    "siren", "sirens", "sirene", "sirenes", "sirena", "sirenas", "sirenen", "sireen", "syrena", "panic", "sos", "valve",
    "unlatch", "strike", "buzzer", "keypress", "squawk", "warning device",
)
# A switch of these is a light, though it hangs at a door: "Garage light".
_LIGHT_WORDS = (
    "light", "lights", "lighting", "lamp", "lamps", "licht", "lichter", "lampe", "lampen", "leuchte", "beleuchtung",
    "lumière", "lumiere", "éclairage", "eclairage", "luz", "luces", "luzes", "lámpara", "lampara", "lâmpada", "lampada",
    "luce", "luci", "verlichting", "belysning", "ljus", "lys", "lampa", "światło", "swiatlo", "oświetlenie", "oswietlenie",
)
# What is on or off, and may be no more than a flag an automation waits for.
SWITCHES = frozenset({"switch", "input_boolean"})
_ENTITY = re.compile(r"\b[a-z_]+\.[a-z0-9_]+\b")
# The covers that only shade a room. Every other one may be a way in.
SHADE_CLASSES = frozenset({"shade", "blind", "curtain", "shutter", "awning"})
_GUARDS = frozenset({"lock", "siren", "alarm_control_panel", "valve"})

_OPENING: dict[str, frozenset[str]] = {
    "lock": frozenset({"unlock", "open"}),
    "alarm_control_panel": frozenset({"alarm_disarm", "alarm_trigger"}),
    "siren": frozenset({"turn_on", "toggle"}),
    "valve": frozenset({"open_valve", "toggle", "set_valve_position"}),
}
# Those whose other services do no harm.
_OURS = frozenset({*_OPENING, "cover", "homeassistant", "group", "scene", "script", "automation"})
_COVER_OPENS = frozenset({"open_cover", "toggle", "set_cover_position"})
_STARTS = frozenset({"turn_on", "toggle", "press", "trigger"})
# Actions that are a script of their own, known by their name alone.
_NAMED_ACTIONS = frozenset({"rest_command", "shell_command", "python_script", "pyscript", "esphome"})
# Actions that send something as it is: only its words say what for.
_RAW_ACTIONS = frozenset({"mqtt", "zwave_js", "zha", "knx", "modbus", "remote", "ifttt", "number", "select", "input_select", "conversation"})
# Actions that only tell somebody something, whatever their text says.
_TELLING = frozenset({"notify", "tts", "persistent_notification", "assist_satellite", "logbook", "system_log"})
# What any integration may do to a door or an alarm.
_SAFE_SERVICE = re.compile(r"(alarm_)?arm(_\w+)?|lock|close(_\w+)?")
_TARGETS = ("entity_id", "device_id", "area_id", "floor_id", "label_id")
_DEVICE_OPENS = frozenset({"unlock", "open", "disarm", "trigger", "toggle", "turn_on", "set_position"})


class Home:
    """What the check reads of the home, plain so it is tested alone."""

    def __init__(
        self,
        name_of: Callable[[str], str],
        class_of: Callable[[str], str],
        members_of: Callable[[str], Iterable[str]],
        siblings_of: Callable[[str], Iterable[str]],
        steps_of: Callable[[str], Any],
        entity_of: Callable[[str], str | None],
        heard_by: Callable[[str], Iterable[str]] = lambda _: (),
        for_guests: bool = False,
    ) -> None:
        self.for_guests = for_guests
        self.name_of = name_of
        self.class_of = class_of
        # The entities a scene or a group sets.
        self.members_of = members_of
        # The other entities of its device.
        self.siblings_of = siblings_of
        # A script's or an automation's steps, None without any.
        self.steps_of = steps_of
        # The entity a registry id stands for, for device actions.
        self.entity_of = entity_of
        # The automations that name a button, or that a change of it sets off.
        self.heard_by = heard_by


def _domain(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def _says_so(text: str) -> bool:
    return _is_named_so({"id": "", "name": text}) or has_word(text, _MORE_WORDS)


def _named(home: Home, entity_id: str) -> bool:
    text = f"{home.name_of(entity_id)} {entity_id}"
    return _says_so(text) and not (home.for_guests and _domain(entity_id) in SWITCHES and has_word(text, _LIGHT_WORDS))


def _is_guard(home: Home, entity_id: str) -> bool:
    """A lock, a siren, an alarm, a valve or a cover that is no shade."""
    domain = _domain(entity_id)
    return domain in _GUARDS or domain == "cover" and home.class_of(entity_id) not in SHADE_CLASSES


def _is_moved(home: Home, entity_id: str, seen: frozenset[str]) -> bool:
    """Whether to turn it on, or to set it from a scene, may open."""
    if _domain(entity_id) == "cover" or _domain(entity_id) in _GUARDS:
        return _is_guard(home, entity_id)
    return _started(home, entity_id, seen)


def opens(home: Home, entity_id: str, _seen: frozenset[str] = frozenset()) -> bool:
    """Whether running or pressing it may open, unlock, disarm or sound."""
    if entity_id in _seen:
        return False
    seen = _seen | {entity_id}
    if _named(home, entity_id):
        return True
    domain = _domain(entity_id)
    if domain == "scene":
        return any(_is_moved(home, one, seen) for one in home.members_of(entity_id))
    if domain in ("button", "input_button"):
        return (
            any(_is_guard(home, one) for one in home.siblings_of(entity_id))
            or any(opens(home, one, seen) for one in home.heard_by(entity_id))
            or home.for_guests and _walk(home, home.steps_of(entity_id), seen)
        )
    if domain in ("script", "automation"):
        return _walk(home, home.steps_of(entity_id), seen)
    return home.for_guests and domain in SWITCHES and sets_off(home, entity_id, seen)


def sets_off(home: Home, entity_id: str, _seen: frozenset[str] = frozenset()) -> bool:
    """Whether a change of it opens something: by its own actions, as a switch
    made from a template has them, or by an automation that hears it."""
    seen = _seen | {entity_id}
    if _walk(home, home.steps_of(entity_id), seen):
        return True
    for one in home.heard_by(entity_id):
        steps = home.steps_of(one)
        # By what it does: "Lights on when the door opens" opens nothing. One
        # that cannot be read is told by its name.
        if one not in seen and (_named(home, one) if steps is None else _walk(home, steps, seen | {one})):
            return True
    return False


def _walk(home: Home, held: Any, seen: frozenset[str]) -> bool:
    if isinstance(held, Mapping):
        action = held.get("action", held.get("service", held.get("service_template")))
        if action is not None and not isinstance(action, Mapping | list | tuple):
            return _step(home, action, held, seen)
        if "device_id" in held and "type" in held:
            return _device_step(home, held, seen)
        if isinstance(held.get("scene"), str):
            return opens(home, held["scene"], seen)
        return any(_walk(home, one, seen) for one in held.values())
    if isinstance(held, list | tuple):
        return any(_walk(home, one, seen) for one in held)
    return False


def _targets(step: Mapping[str, Any]) -> tuple[list[str], bool]:
    """The entities a step names, and whether it has others that cannot be
    told: a template, an area, a device."""
    out: list[str] = []
    unknown = False
    for part in (step, step.get("target"), step.get("data"), step.get("service_data"), step.get("data_template")):
        if part is None:
            continue
        if not isinstance(part, Mapping):
            unknown = True
            continue
        for key in _TARGETS:
            held = part.get(key)
            if held is None:
                continue
            for one in held if isinstance(held, list | tuple | set) else str(held).split(","):
                text = str(one).strip()
                if key == "entity_id" and isinstance(one, str) and "." in text and "{" not in text:
                    out.append(text)
                else:
                    unknown = True
    return out, unknown


def _step(home: Home, action: Any, step: Mapping[str, Any], seen: frozenset[str]) -> bool:
    if not isinstance(action, str) or "{" in action or "." not in action:
        return True
    domain, service = action.lower().split(".", 1)
    if service in _OPENING.get(domain, ()):
        return True
    ids, unknown = _targets(step)
    if domain == "cover" and service in _COVER_OPENS:
        return unknown or not ids or any(home.class_of(one) not in SHADE_CLASSES for one in ids)
    if domain in ("homeassistant", "group") and service in _STARTS:
        return unknown or any(_is_moved(home, one, seen) for one in ids)
    if domain == "scene" and service == "apply":
        data = step.get("data")
        held = data.get("entities") if isinstance(data, Mapping) else None
        return not isinstance(held, Mapping) or any(_is_moved(home, str(one), seen) for one in held)
    if domain == "script" and service not in ("turn_on", "turn_off", "toggle", "reload"):
        return opens(home, action.lower(), seen)
    if domain in ("script", "scene", "automation", "button", "input_button", "switch", "input_boolean") and service in _STARTS:
        # A switch by its area is lights and plugs; a button by its area may
        # be anything.
        return (unknown and domain not in ("switch", "input_boolean")) or any(_started(home, one, seen) for one in ids)
    if domain in _NAMED_ACTIONS:
        return _named(home, action.lower())
    if domain in _RAW_ACTIONS:
        # A number set from a template is still a number.
        return domain != "number" and _has_template([step.get("data"), step.get("target")]) or _says_so(" ".join(_texts(step)))
    if domain in _OURS or domain in _TELLING or _SAFE_SERVICE.fullmatch(service):
        return False
    # Another integration's own action.
    return _says_so(action) or any(_is_guard(home, one) for one in ids)


def _has_template(held: Any) -> bool:
    if isinstance(held, Mapping):
        return any(_has_template(one) for one in held.values())
    if isinstance(held, list | tuple | set):
        return any(_has_template(one) for one in held)
    # A script that was checked holds an object for each.
    return "{{" in held or "{%" in held if isinstance(held, str) else hasattr(held, "template")


def _texts(held: Any) -> list[str]:
    """Every text of a step, the names and ids it holds."""
    held = getattr(held, "template", held)
    if isinstance(held, Mapping):
        return [text for one in held.values() for text in _texts(one)]
    if isinstance(held, list | tuple | set):
        return [text for one in held for text in _texts(one)]
    return [held] if isinstance(held, str) else []


def _started(home: Home, entity_id: str, seen: frozenset[str]) -> bool:
    if entity_id in seen:
        return False
    # A group may hold another, or a script.
    inside = seen | {entity_id}
    if any(_is_moved(home, one, inside) for one in home.members_of(entity_id)):
        return True
    if _domain(entity_id) in ("light", "fan", "climate", "media_player", "humidifier", "group"):
        return False
    return opens(home, entity_id, seen)


def _device_step(home: Home, step: Mapping[str, Any], seen: frozenset[str]) -> bool:
    domain, kind = str(step.get("domain", "")), str(step.get("type", ""))
    held = step.get("entity_id")
    entity_id = home.entity_of(held) if isinstance(held, str) else None
    if domain in _GUARDS:
        return kind in _DEVICE_OPENS
    if domain == "cover":
        return kind in _DEVICE_OPENS and (entity_id is None or home.class_of(entity_id) not in SHADE_CLASSES)
    if kind in ("press", "turn_on", "toggle") and domain in ("button", "switch"):
        return entity_id is None or _started(home, entity_id, seen)
    if domain in _RAW_ACTIONS and _says_so(" ".join(_texts(step))):
        return True
    return kind == "warn" or _says_so(kind)


# ── on a real Home Assistant ──────────────────────────────────────────


def home_of(hass: Any, for_guests: bool = False) -> Home:
    from homeassistant.helpers import entity_registry as er

    registry = er.async_get(hass)

    def attribute(entity_id: str, key: str) -> Any:
        state = hass.states.get(entity_id)
        return None if state is None else state.attributes.get(key)

    def name_of(entity_id: str) -> str:
        entry = registry.async_get(entity_id)
        names = [attribute(entity_id, "friendly_name")]
        if entry is not None:
            names += [entry.name, entry.original_name]
        return " ".join(name for name in names if isinstance(name, str))

    def class_of(entity_id: str) -> str:
        entry = registry.async_get(entity_id)
        held = attribute(entity_id, "device_class")
        if entry is not None:
            held = entry.device_class or held or entry.original_device_class
        return str(held).lower() if held else ""

    def members_of(entity_id: str) -> list[str]:
        held = attribute(entity_id, "entity_id")
        return [one for one in held if isinstance(one, str)] if isinstance(held, list | tuple | set) else []

    def siblings_of(entity_id: str) -> list[str]:
        entry = registry.async_get(entity_id)
        if entry is None or not entry.device_id:
            return []
        return [one.entity_id for one in er.async_entries_for_device(registry, entry.device_id)]

    def steps_of(entity_id: str) -> Any:
        component = hass.data.get(_domain(entity_id))
        entity = component.get_entity(entity_id) if hasattr(component, "get_entity") else None
        script = getattr(entity, "script", None) or getattr(entity, "action_script", None)
        if script is not None:
            return getattr(script, "sequence", None)
        # Made from a template: a script for each thing it can do.
        own = getattr(entity, "_action_scripts", None)
        return [getattr(one, "sequence", None) for one in own.values()] if isinstance(own, Mapping) and own else None

    def entity_of(held: str) -> str | None:
        if "." in held:
            return held
        entry = registry.async_get(held)
        return None if entry is None else entry.entity_id

    waits: dict[str, list[str]] = {}
    has_looked = False

    def waiting() -> dict[str, list[str]]:
        """The entities in the triggers of each automation, read once."""
        nonlocal has_looked
        if has_looked:
            return waits
        has_looked = True
        for one in getattr(hass.data.get("automation"), "entities", ()):
            held = getattr(one, "_trigger_config", None)
            for text in {text for text in _texts(held) if text}:
                # A device's trigger names the registry's id.
                known = registry.async_get(text) if "." not in text and len(text) == 32 else None
                for entity_id in [known.entity_id] if known is not None else _ENTITY.findall(text):
                    waits.setdefault(entity_id, []).append(one.entity_id)
        return waits

    def heard_by(entity_id: str) -> list[str]:
        if _domain(entity_id) not in ("button", "input_button"):
            return waiting().get(entity_id, [])
        try:
            from homeassistant.components.automation import automations_with_entity

            return automations_with_entity(hass, entity_id)
        except Exception:  # noqa: BLE001 (a home without automations)
            return []

    return Home(name_of, class_of, members_of, siblings_of, steps_of, entity_of, heard_by, for_guests)


def opens_in(hass: Any, entity_id: str) -> bool:
    return opens(home_of(hass), entity_id)
