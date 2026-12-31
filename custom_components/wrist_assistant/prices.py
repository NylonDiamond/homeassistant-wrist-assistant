"""What power costs from the start of today to as far as is known.

The signed ``prices_get`` ``{entity_id}`` (app repo
``docs/many_more_looks_plan_2026-12.md``) answers ``{"unit": "SEK/kWh",
"prices": [[start, price], ...]}`` for a price sensor: seconds since 1970, in
the sensor's own unit, oldest first, each hour or quarter once.

Where they come from, the first that knows any:

1. The sensor's own lists. Every integration has its own: Nord Pool (HACS) and
   Energi Data Service ``raw_today`` and ``raw_tomorrow``, ENTSO-e ``prices``,
   ``prices_today`` and ``prices_tomorrow``, EPEX Spot ``data``, Frank Energie
   ``prices``, Zonneplan ``forecast``, Amber ``forecasts``, Octopus ``rates``,
   PVPC ``price_00h`` and so on, others ``today`` and ``tomorrow``, also as bare
   numbers from midnight on (:data:`FAMILIES`).
2. The lists of another entity of the same device: ENTSO-e has them only on its
   average, Octopus on its events, Amber on its forecast.
3. The price actions of Home Assistant, when their integration made the sensor:
   ``nordpool.get_prices_for_date``, ``tibber.get_prices``,
   ``energyzero.get_energy_prices`` and easyEnergy's.

A sensor nobody knows more of than its state is refused as ``no_prices``.
:func:`async_has_hours` says whether a price changes through the day at all, for
a page that is to have a tile of it. Everything above :func:`async_prices` is
pure and tested without Home Assistant.
"""

from __future__ import annotations

import asyncio
import logging
import math
import re
from collections.abc import Iterable, Mapping
from datetime import date, datetime, timedelta, tzinfo
from typing import Any
from zoneinfo import ZoneInfo

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

# The lists, those that belong together in one row. Those with their own times
# come first: of two that reach as far the first one counts.
FAMILIES: tuple[tuple[str, ...], ...] = (
    ("raw_today", "raw_tomorrow"),
    ("prices",),
    ("prices_today", "prices_tomorrow"),
    ("data",),
    ("forecast",),
    ("forecasts",),
    ("rates",),
    ("today", "tomorrow"),
)
_TIMES = (
    "start", "start_time", "starts_at", "startsAt", "start_date", "from", "hour", "time", "datetime", "timestamp",
    "begin", "date",
)
_PRICES = ("total", "value_inc_vat", "value", "price", "per_kwh", "price_tax_included", "electricity_price")
_PER_KWH = re.compile(r"(?:market_|total_)?price\w*_per_kwh")
# Zonneplan counts in ten millionths of a euro.
_TINY = {"price_tax_included": 1e-7, "electricity_price": 1e-7}
_PVPC = re.compile(r"price_(next_day_)?(\d\d)h(_d)?")
# Five minutes apart for two days, with room to spare.
MAX_PRICES = 600
# Power is sold by the day of this place, also where the clock is another.
_MARKET = ZoneInfo("Europe/Oslo")

# How long an action's answer is kept, with prices and without: tomorrow's come
# some time in the afternoon.
_KEEP_S = 3600
_KEEP_NONE_S = 600
_ACTION_TIMEOUT_S = 10
# The integrations whose prices always change through the day, and the action
# that tells them where the sensor has no list. Octopus has flat tariffs too.
_HOURLY: dict[str, str | None] = {
    "nordpool": "get_prices_for_date",
    "tibber": "get_prices",
    "energyzero": "get_energy_prices",
    "easyenergy": "get_energy_usage_prices",
    **dict.fromkeys(
        ("amberelectric", "energidataservice", "entsoe", "epex_spot", "frank_energie", "pvpc_hourly_pricing", "zonneplan_one")
    ),
}
# How long the making of a page waits for them.
_HOURS_TIMEOUT_S = 5
_CACHE_KEY = f"{DOMAIN}.price_actions"

type Prices = dict[int, float]


class PricesError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


# ── reading a list ────────────────────────────────────────────────────


def number(raw: Any) -> float | None:
    if raw is None or isinstance(raw, bool):
        return None
    try:
        value = float(raw)
    except (TypeError, ValueError):
        return None
    return value if math.isfinite(value) else None


def moment(raw: Any, tz: tzinfo) -> int | None:
    """A start in seconds since 1970. One with no zone is the home's."""
    if isinstance(raw, str):
        try:
            raw = datetime.fromisoformat(raw.strip())
        except ValueError:
            return None
    if isinstance(raw, datetime):
        return int((raw if raw.tzinfo is not None else raw.replace(tzinfo=tz)).timestamp())
    value = number(raw)
    if value is None or value < 1e9:
        return None
    # Some count thousandths.
    return int(value / 1000 if value > 1e11 else value)


def _price(row: Mapping[str, Any]) -> float | None:
    keys = [*_PRICES, *(key for key in row if isinstance(key, str) and _PER_KWH.fullmatch(key))]
    for key in keys:
        held = row.get(key)
        if isinstance(held, Mapping):
            held = held.get("amount")
        value = number(held)
        if value is not None:
            return value * _TINY.get(key, 1)
    return None


def dated(held: Any, tz: tzinfo) -> Prices:
    """The rows that have a time and a price of their own."""
    out: Prices = {}
    pairs: Iterable[tuple[Any, float | None]]
    if isinstance(held, Mapping):
        pairs = ((key, number(value)) for key, value in held.items())
    elif isinstance(held, list | tuple):
        rows = [row for row in held if isinstance(row, Mapping)]
        pairs = ((next((row[key] for key in _TIMES if row.get(key) is not None), None), _price(row)) for row in rows)
    else:
        return out
    for raw, price in pairs:
        at = moment(raw, tz)
        if at is not None and price is not None:
            out.setdefault(at, price)
    return out


def _midnight(day: date, tz: tzinfo) -> int:
    return int(datetime(day.year, day.month, day.day, tzinfo=tz).timestamp())


def spread(held: Any, day: date, tz: tzinfo) -> Prices:
    """Bare numbers from midnight on: hours, halves or quarters. A list of 24
    on a day of 23 or 25 hours goes by the clock on the wall."""
    if not isinstance(held, list | tuple) or not held or any(isinstance(one, Mapping) for one in held):
        return {}
    start = _midnight(day, tz)
    whole = _midnight(day + timedelta(days=1), tz) - start
    for step in (3600, 1800, 900):
        length = len(held) * step
        if length not in (whole, 86400):
            continue
        out: Prices = {}
        for place, raw in enumerate(held):
            price = number(raw)
            if price is None:
                continue
            at = start + place * step
            if length != whole:
                minutes = place * step // 60
                at = int(datetime(day.year, day.month, day.day, minutes // 60, minutes % 60, tzinfo=tz).timestamp())
            out.setdefault(at, price)
        return out
    return {}


def _by_the_hour(attrs: Mapping[str, Any], day: date, tz: tzinfo) -> Prices:
    """PVPC's ``price_00h`` to ``price_23h``, and ``price_next_day_00h``."""
    out: Prices = {}
    for key, raw in attrs.items():
        found = _PVPC.fullmatch(key) if isinstance(key, str) else None
        price = number(raw) if found is not None else None
        if found is None or price is None or int(found[2]) > 23:
            continue
        on = day + timedelta(days=1) if found[1] else day
        at = datetime(on.year, on.month, on.day, int(found[2]), tzinfo=tz, fold=1 if found[3] else 0)
        out[int(at.timestamp())] = price
    return out


def known(attrs: Mapping[str, Any], now: float, day: date, tz: tzinfo) -> Prices:
    """The prices an entity's own attributes hold: of the lists that know the
    price now the one that reaches furthest."""
    best: tuple[tuple[bool, int], Prices] | None = None
    tomorrow = day + timedelta(days=1)
    for family in FAMILIES:
        prices: Prices = {}
        for key in family:
            held = attrs.get(key)
            on = tomorrow if key.endswith("tomorrow") else day
            for at, price in (dated(held, tz) or spread(held, on, tz)).items():
                prices.setdefault(at, price)
        best = _better(best, prices, now)
    best = _better(best, _by_the_hour(attrs, day, tz), now)
    return best[1] if best is not None else {}


def _better(
    best: tuple[tuple[bool, int], Prices] | None, prices: Prices, now: float
) -> tuple[tuple[bool, int], Prices] | None:
    # One row is a price, no list of them.
    if len(prices) < 2:
        return best
    rank = (min(prices) <= now, max(prices))
    return (rank, prices) if best is None or rank > best[0] else best


def from_today(prices: Prices, day: date, tz: tzinfo) -> list[list[float | int]]:
    """In order from the start of today. A stretch that began yesterday and
    still runs at midnight begins there."""
    start = _midnight(day, tz)
    rows = sorted(prices.items())
    kept = [(at, price) for at, price in rows if at >= start]
    before = [price for at, price in rows if start - 86400 <= at < start]
    if before and kept and kept[0][0] > start:
        kept.insert(0, (start, before[-1]))
    return [[at, round(price, 6)] for at, price in kept[:MAX_PRICES]]


def changes(rows: Iterable[Iterable[float]]) -> bool:
    """Whether there is a cheaper hour to wait for: two prices of one day that
    are not the same. A price for each day is none."""
    pairs = [tuple(row) for row in rows]
    return any(
        later[0] - at[0] <= 43200 and later[1] != at[1] for at, later in zip(pairs, pairs[1:], strict=False)
    )


def per_kwh(unit: Any) -> float | None:
    """What a price of a megawatt hour is in this unit, None for another."""
    text = unit.strip().lower() if isinstance(unit, str) else ""
    for ending, factor in (("/kwh", 1e-3), ("/mwh", 1.0), ("/wh", 1e-6)):
        if text.replace(" ", "").endswith(ending):
            return factor
    return None


def at_now(prices: Prices, now: float) -> float | None:
    past = [at for at in prices if at <= now]
    return prices[max(past)] if past else None


# ── on a real Home Assistant ──────────────────────────────────────────


async def async_prices(hass: Any, entity_id: Any, user_id: str | None) -> dict[str, Any]:
    """The ``prices_get`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ
    from homeassistant.util import dt as dt_util

    if not isinstance(entity_id, str) or "." not in entity_id:
        raise PricesError("invalid", "entity_id is required")
    user = None
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
            raise PricesError("not_permitted", "this user may not read that entity")
    state = hass.states.get(entity_id)
    if state is None:
        raise PricesError("not_found", "no such entity")

    local = dt_util.now()
    now, day, tz = local.timestamp(), local.date(), dt_util.get_default_time_zone()
    unit = _unit(state.attributes)
    rows = from_today(known(state.attributes, now, day, tz), day, tz)
    if not rows or "rates" in state.attributes:
        # Octopus has a list for each day.
        others = [
            one for one in _same_device(hass, entity_id)
            if user is None or user.permissions.check_entity(one.entity_id, POLICY_READ)
        ]
        found = _of_the_device(state, others, now, day, tz)
        if found is not None:
            rows = from_today({**found[0], **{int(at): price for at, price in rows}}, day, tz)
            unit = unit or found[1]
    if not rows:
        rows = from_today(await _by_action(hass, entity_id, state, day, tz), day, tz)
    if not rows:
        raise PricesError("no_prices", "this sensor has no list of prices")
    return {"entity_id": entity_id, "unit": unit, "prices": rows}


async def async_has_hours(hass: Any, entity_id: str) -> bool:
    """Whether this price changes through the day, as :func:`async_prices`
    reads it. One whose prices are only missing now (just after a start, its
    service not reached) counts when its integration always has them."""
    try:
        async with asyncio.timeout(_HOURS_TIMEOUT_S):
            return changes((await async_prices(hass, entity_id, None))["prices"])
    except (PricesError, TimeoutError):
        return _only_missing(hass, entity_id)


def _only_missing(hass: Any, entity_id: str) -> bool:
    from homeassistant.helpers import entity_registry as er

    entry, state = er.async_get(hass).async_get(entity_id), hass.states.get(entity_id)
    if entry is None or entry.platform not in _HOURLY:
        return False
    unit = state.attributes.get("unit_of_measurement") if state is not None else None
    # Gas is sold by some of them too.
    if per_kwh(unit or entry.unit_of_measurement) is None:
        return False
    if state is None or state.state in ("unavailable", "unknown"):
        return True
    action = _HOURLY[entry.platform]
    return action is not None and hass.services.has_service(entry.platform, action)


def _unit(attrs: Mapping[str, Any]) -> str | None:
    unit = attrs.get("unit_of_measurement")
    if isinstance(unit, str) and unit:
        return unit
    currency = attrs.get("currency")
    if isinstance(currency, str) and currency:
        return f"{currency}/kWh"
    # Octopus says pounds of its rates, only in its own words.
    return "GBP/kWh" if "rates" in attrs and "tariff_code" in attrs else None


def _same_device(hass: Any, entity_id: str) -> list[Any]:
    """The states of the other entities its integration has on its device."""
    from homeassistant.helpers import entity_registry as er

    registry = er.async_get(hass)
    entry = registry.async_get(entity_id)
    if entry is None or not entry.device_id:
        return []
    return [
        state
        for one in er.async_entries_for_device(registry, entry.device_id)
        if one.entity_id != entity_id and one.platform == entry.platform and (state := hass.states.get(one.entity_id)) is not None
    ]


def _of_the_device(state: Any, others: list[Any], now: float, day: date, tz: tzinfo) -> tuple[Prices, str | None] | None:
    """The prices another entity of the device has for this one."""
    unit, channel = state.attributes.get("unit_of_measurement"), state.attributes.get("channel_type")
    rates: Prices = {}
    lists: list[tuple[Prices, str | None]] = []
    for other in others:
        attrs = other.attributes
        prices = known(attrs, now, day, tz)
        if not prices or attrs.get("channel_type") != channel:
            continue
        own = _unit(attrs)
        if "rates" in attrs:
            rates |= prices
            unit = unit or own
        elif unit is None or own == unit:
            lists.append((prices, own))
    if rates:
        return rates, unit
    # The one that says now what the sensor says, else the first.
    value = number(state.state)
    for prices, own in lists:
        current = at_now(prices, now)
        if value is not None and current is not None and abs(current - value) <= max(0.005, abs(value) * 0.02):
            return prices, own
    return lists[0] if lists else None


# ── the price actions ─────────────────────────────────────────────────


async def _by_action(hass: Any, entity_id: str, state: Any, day: date, tz: tzinfo) -> Prices:
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    entry = er.async_get(hass).async_get(entity_id)
    scale = per_kwh(state.attributes.get("unit_of_measurement"))
    if entry is None or scale is None:
        return {}
    device = dr.async_get(hass).async_get(entry.device_id) if entry.device_id else None
    if entry.platform == "nordpool":
        return await _nordpool(hass, entry, device, scale, day, tz)
    if entry.platform == "tibber":
        return await _tibber(hass, entry, device, state, day, tz)
    if entry.platform == "energyzero":
        more: dict[str, Any] = {}
        if "all_in" in entry.unique_id:
            more["price_type"] = "all_in"
        owner = hass.config_entries.async_get_entry(entry.config_entry_id)
        if owner is not None and "quarter_hourly" in owner.options.values():
            more["interval"] = "quarter"
        return await _by_day(hass, "energyzero", "get_energy_prices", entry, more, day, tz)
    if entry.platform == "easyenergy":
        back = "energy_return" in entry.unique_id
        more = {} if back else {"incl_vat": True}
        name = "get_energy_return_prices" if back else "get_energy_usage_prices"
        return await _by_day(hass, "easyenergy", name, entry, more, day, tz)
    return {}


async def _call(hass: Any, domain: str, name: str, data: dict[str, Any]) -> Any:
    """An action's answer, None when it has none. Kept for a while, since
    several tiles ask, and some actions go out to the internet."""
    cache: dict[str, tuple[float, Any]] = hass.data.setdefault(_CACHE_KEY, {})
    key, now = f"{domain}.{name} {sorted(data.items())}", hass.loop.time()
    for old in [one for one, (until, _) in cache.items() if until <= now]:
        del cache[old]
    if key in cache:
        return cache[key][1]
    if not hass.services.has_service(domain, name):
        return None
    try:
        async with asyncio.timeout(_ACTION_TIMEOUT_S):
            reply = await hass.services.async_call(domain, name, data, blocking=True, return_response=True)
    except Exception as err:  # noqa: BLE001 (no prices for that day yet, or another integration's own trouble)
        _LOGGER.debug("%s.%s has no prices: %s", domain, name, err)
        reply = None
    has_any = isinstance(reply, Mapping) and any(reply.values())
    cache[key] = (now + (_KEEP_S if has_any else _KEEP_NONE_S), reply)
    return reply


async def _nordpool(hass: Any, entry: Any, device: Any, scale: float, day: date, tz: tzinfo) -> Prices:
    """Its action has prices of a megawatt hour, its sensors of a kilowatt
    hour."""
    areas = [one[1] for one in getattr(device, "identifiers", ()) if len(one) == 2 and one[0] == "nordpool"]
    first, last = _midnight(day, tz), _midnight(day + timedelta(days=2), tz) - 1
    on, until = (datetime.fromtimestamp(at, _MARKET).date() for at in (first, last))
    out: Prices = {}
    while on <= until:
        data = {"config_entry": entry.config_entry_id, "date": on.isoformat(), **({"areas": areas[:1]} if areas else {})}
        reply = await _call(hass, "nordpool", "get_prices_for_date", data)
        if isinstance(reply, Mapping) and reply:
            rows = reply.get(areas[0]) if areas else next(iter(reply.values()))
            out |= {at: price * scale for at, price in dated(rows, tz).items()}
        on += timedelta(days=1)
    return out


async def _tibber(hass: Any, entry: Any, device: Any, state: Any, day: date, tz: tzinfo) -> Prices:
    """One answer for all homes, each under its name."""
    start, end = (datetime.fromtimestamp(_midnight(day + timedelta(days=more), tz), tz).isoformat() for more in (0, 2))
    reply = await _call(hass, "tibber", "get_prices", {"start": start, "end": end})
    homes = reply.get("prices") if isinstance(reply, Mapping) else None
    if not isinstance(homes, Mapping) or not homes:
        return {}
    if len(homes) == 1:
        return dated(next(iter(homes.values())), tz)
    names = (state.attributes.get("app_nickname"), getattr(device, "name", None))
    return dated(next((homes[name] for name in names if name in homes), None), tz)


async def _by_day(
    hass: Any, domain: str, name: str, entry: Any, more: dict[str, Any], day: date, tz: tzinfo
) -> Prices:
    """A day at a time: one without prices yet fails the whole ask."""
    out: Prices = {}
    for on in (day, day + timedelta(days=1)):
        start = _midnight(on, tz)
        end = _midnight(on + timedelta(days=1), tz) - 1
        data = {
            "config_entry": entry.config_entry_id,
            "start": datetime.fromtimestamp(start, tz).isoformat(),
            "end": datetime.fromtimestamp(end, tz).isoformat(),
            **({"incl_vat": True} if domain == "energyzero" else {}),
            **more,
        }
        reply = await _call(hass, domain, name, data)
        if isinstance(reply, Mapping):
            out |= dated(reply.get("prices"), tz)
    return out
