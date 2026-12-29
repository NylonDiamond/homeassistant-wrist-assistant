"""What a script asks for, for the tile whose rings turn to the words.

The signed ``script_fields_get`` ``{entity_id}`` (app repo
``docs/many_more_looks_plan_2026-12.md``) answers ``{"fields": [{"key", "name",
"required", "default", "choices"?: [{"value", "name"}]}]}`` in the script's own
order. ``choices`` are the words a person picks from, read from the field's
selector:

* ``select``: its options with their labels.
* ``boolean``: On and Off.
* ``area`` and ``entity``: the areas and entities that fit its filter, by name.
* ``number``: each value, when there are 12 steps or fewer.

A field without a short list (a text, a duration, a list of several, more than
:data:`MAX_CHOICES`) has no ``choices``. ``default`` is null without one.

The pure part (:func:`script_fields`) takes the areas and entities as plain
rows, so it is tested without Home Assistant.
"""

from __future__ import annotations

import math
import re
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from typing import Any

from homeassistant.core import HomeAssistant

MAX_CHOICES = 60
MAX_STEPS = 12
MAX_NAME = 80


class ScriptFieldsError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass(frozen=True)
class EntityRow:
    entity_id: str
    name: str
    area_id: str | None = None
    device_id: str | None = None
    integration: str | None = None
    attributes: Mapping[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class DeviceRow:
    area_id: str | None = None
    integrations: frozenset[str] = frozenset()
    manufacturer: str | None = None
    model: str | None = None
    model_id: str | None = None


@dataclass
class Home:
    """The home's areas (id to name), entities and devices (id to row)."""

    areas: dict[str, str] = field(default_factory=dict)
    entities: list[EntityRow] = field(default_factory=list)
    devices: dict[str, DeviceRow] = field(default_factory=dict)


def _list(value: Any) -> list[Any]:
    if value is None:
        return []
    return list(value) if isinstance(value, (list, tuple, set, frozenset)) else [value]


def _filters(value: Any) -> list[Mapping[str, Any]]:
    return [row for row in _list(value) if isinstance(row, Mapping)]


def _device_fits(row: DeviceRow | None, rule: Mapping[str, Any]) -> bool:
    if row is None:
        return False
    if rule.get("integration") and rule["integration"] not in row.integrations:
        return False
    return all(not rule.get(key) or rule[key] == getattr(row, key) for key in ("manufacturer", "model", "model_id"))


def _entity_fits(row: EntityRow, rule: Mapping[str, Any], home: Home) -> bool:
    """Whether an entity passes one filter of a selector."""
    attributes = row.attributes
    if (domains := _list(rule.get("domain"))) and row.entity_id.split(".", 1)[0] not in domains:
        return False
    if (classes := _list(rule.get("device_class"))) and attributes.get("device_class") not in classes:
        return False
    if (units := _list(rule.get("unit_of_measurement"))) and attributes.get("unit_of_measurement") not in units:
        return False
    if rule.get("integration") and row.integration != rule["integration"]:
        return False
    # Home Assistant has made numbers of the features' names. One is enough.
    masks = [mask for mask in _list(rule.get("supported_features")) if isinstance(mask, int)]
    features = attributes.get("supported_features")
    features = features if isinstance(features, int) else 0
    if masks and not any(features & mask == mask for mask in masks):
        return False
    for key, wanted in (rule.get("capabilities") or {}).items():
        has = _list(attributes.get(key))
        if not any(all(one in has for one in _list(group)) for group in _list(wanted)):
            return False
    device = rule.get("device")
    return not isinstance(device, Mapping) or _device_fits(home.devices.get(row.device_id or ""), device)


def _number(value: float) -> int | float:
    value = round(value, 6)
    return int(value) if value == int(value) else value


def _choice(value: Any, name: Any) -> dict[str, Any]:
    return {"value": value, "name": " ".join(str(name).split())[:MAX_NAME] or str(value)}


def _by_name(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(rows, key=lambda row: str(row["name"]).casefold())


def _select(config: Mapping[str, Any], home: Home) -> list[dict[str, Any]]:
    out, seen = [], set()
    for option in _list(config.get("options")):
        value = option.get("value") if isinstance(option, Mapping) else option
        if not isinstance(value, str) or value in seen:
            continue
        seen.add(value)
        out.append(_choice(value, (option.get("label") if isinstance(option, Mapping) else None) or value))
    return _by_name(out) if config.get("sort") else out


def _boolean(config: Mapping[str, Any], home: Home) -> list[dict[str, Any]]:
    return [_choice(True, "On"), _choice(False, "Off")]


def _area(config: Mapping[str, Any], home: Home) -> list[dict[str, Any]]:
    entity_rules, device_rules = _filters(config.get("entity")), _filters(config.get("device"))
    fits = set(home.areas)
    if entity_rules:
        fits &= {
            area for row in home.entities
            if (area := row.area_id or getattr(home.devices.get(row.device_id or ""), "area_id", None))
            and any(_entity_fits(row, rule, home) for rule in entity_rules)
        }
    if device_rules:
        fits &= {
            row.area_id for row in home.devices.values()
            if row.area_id and any(_device_fits(row, rule) for rule in device_rules)
        }
    return _by_name([_choice(area, name) for area, name in home.areas.items() if area in fits])


def _entity(config: Mapping[str, Any], home: Home) -> list[dict[str, Any]]:
    # The older keys stand beside the filter, and both count.
    older = {key: config[key] for key in ("integration", "domain", "device_class") if config.get(key)}
    rules = _filters(config.get("filter"))
    only, never = _list(config.get("include_entities")), _list(config.get("exclude_entities"))
    return _by_name([
        _choice(row.entity_id, row.name) for row in home.entities
        if row.entity_id not in never and (not only or row.entity_id in only)
        and _entity_fits(row, older, home)
        and (not rules or any(_entity_fits(row, rule, home) for rule in rules))
    ])


def _numbers(config: Mapping[str, Any], home: Home) -> list[dict[str, Any]]:
    least, most, step = config.get("min"), config.get("max"), config.get("step", 1)
    for value in (least, most, step):
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
            return []
    steps = (most - least) / step if step > 0 else 0
    if not 0 < steps <= MAX_STEPS + 1e-6:
        return []
    unit = config.get("unit_of_measurement")
    unit = unit if isinstance(unit, str) else ""
    # 21° and 50%, but 5 min.
    space = "" if not unit or unit[0] in "%°" else " "
    values = [_number(least + step * place) for place in range(int(steps + 1e-6) + 1)]
    return [_choice(value, f"{value}{space}{unit}") for value in values]


_CHOICES: dict[str, Callable[[Mapping[str, Any], Home], list[dict[str, Any]]]] = {
    "select": _select, "boolean": _boolean, "area": _area, "entity": _entity, "number": _numbers,
}


def choices(selector: Any, home: Home) -> list[dict[str, Any]] | None:
    """The words of a selector, None when it has no short list of them."""
    if not isinstance(selector, Mapping) or len(selector) != 1:
        return None
    kind, config = next(iter(selector.items()))
    config = config if isinstance(config, Mapping) else {}
    if kind not in _CHOICES or config.get("multiple"):
        return None
    found = _CHOICES[kind](config, home)
    return found if 0 < len(found) <= MAX_CHOICES else None


def _plain(value: Any) -> Any:
    """A default as JSON can carry it, else None."""
    if isinstance(value, bool) or value is None or isinstance(value, (str, int)):
        return value
    if isinstance(value, float):
        # 5.0 is the 5 among the choices.
        return _number(value) if math.isfinite(value) else None
    if isinstance(value, (list, tuple)):
        return [_plain(item) for item in value]
    if isinstance(value, Mapping):
        return {str(key): _plain(item) for key, item in value.items()}
    return None


def script_fields(fields: Any, home: Callable[[], Home]) -> list[dict[str, Any]]:
    """The fields as the op answers them. ``home`` is asked for once, and only
    when a field picks from it."""
    out: list[dict[str, Any]] = []
    kept: Home | None = None
    for key, config in fields.items() if isinstance(fields, Mapping) else ():
        config = config if isinstance(config, Mapping) else {}
        said = config.get("name")
        name = said if isinstance(said, str) and said.strip() else re.sub(r"_+", " ", str(key)).strip().capitalize()
        row: dict[str, Any] = {
            "key": str(key), "name": " ".join(name.split())[:MAX_NAME] or str(key),
            "required": config.get("required") is True, "default": _plain(config.get("default")),
        }
        selector = config.get("selector")
        if kept is None and isinstance(selector, Mapping) and selector.keys() & {"area", "entity"}:
            kept = home()
        words = choices(selector, kept or Home())
        if words is not None:
            row["choices"] = words
        out.append(row)
    return out


# ── Home Assistant ────────────────────────────────────────────────────


def _home(hass: HomeAssistant, may_read: Callable[[str], bool]) -> Home:
    """The areas, and what the user may read of the entities."""
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    from .device_lookup import effective_area_id, every_device

    entities, home = er.async_get(hass), Home()
    home.areas = {area.id: area.name for area in ar.async_get(hass).async_list_areas()}
    for state in hass.states.async_all():
        entry = entities.async_get(state.entity_id)
        if not may_read(state.entity_id) or (entry is not None and entry.hidden_by is not None):
            continue
        home.entities.append(EntityRow(
            state.entity_id, state.name,
            entry.area_id if entry is not None else None, entry.device_id if entry is not None else None,
            entry.platform if entry is not None else None, state.attributes,
        ))
    devices = dr.async_get(hass)
    for device in every_device(devices):
        # One entry since Home Assistant 2026.8, a set of them before.
        owner = getattr(device, "config_entry_id", None)
        integrations = {
            entry.domain for entry_id in (device.config_entries if owner is None else (owner,))
            if (entry := hass.config_entries.async_get_entry(entry_id)) is not None
        }
        # A child device has no maker and no model, and Home Assistant's own
        # filters do not give it its parent's.
        child = getattr(device, "parent_device_id", None) is not None
        made = (None, None, None) if child else (device.manufacturer, device.model, getattr(device, "model_id", None))
        home.devices[device.id] = DeviceRow(effective_area_id(devices, device), frozenset(integrations), *made)
    return home


async def async_script_fields(hass: HomeAssistant, entity_id: Any, user_id: str | None) -> dict[str, Any]:
    """The reply of ``script_fields_get``. Raises :class:`ScriptFieldsError`."""
    if not isinstance(entity_id, str) or not re.fullmatch(r"script\.[a-z0-9_]+", entity_id):
        raise ScriptFieldsError("invalid", "entity_id must be a script")
    # A device paired before users were bound may read everything.
    may_read: Callable[[str], bool] = lambda _: True
    if user_id is not None:
        from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ

        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_CONTROL):
            raise ScriptFieldsError("not_permitted", "this user may not run that script")
        permissions = user.permissions
        may_read = lambda one: permissions.check_entity(one, POLICY_READ)
    component = hass.data.get("script")
    script = component.get_entity(entity_id) if component is not None else None
    if script is None:
        raise ScriptFieldsError("not_found", "no such script")
    # A script whose configuration is broken has no fields to tell.
    return {"fields": script_fields(getattr(script, "fields", None), lambda: _home(hass, may_read))}
