"""Prices, what is usual, where somebody was, calling people and the timers of
a script and a button in a real Home Assistant.

A Home Assistant of its own starts in a folder of the test, with a recorder and
two phones registered as the Home Assistant app does it. Their pushes go to a
small server of the test, never out of this machine.

Home Assistant is no part of the test requirements, so these are skipped
without it. To run them:

    uv venv --python 3.14 /tmp/ha && VIRTUAL_ENV=/tmp/ha uv pip install homeassistant -r tests/requirements.txt
    /tmp/ha/bin/python -m pytest tests/test_answers_home.py
"""

from __future__ import annotations

import asyncio
import importlib
import socket
import sys
import time
import types
from datetime import timedelta
from importlib import metadata
from pathlib import Path
from types import SimpleNamespace

import pytest

try:
    metadata.version("homeassistant")
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_answers_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
pr, us, ud, ph, un, ta, rp = (
    importlib.import_module(f"{_PKG}.{name}")
    for name in ("prices", "usual", "usual_day", "phone_ring", "unattended", "timed_actions", "reported")
)

CONFIG = """
homeassistant:
  time_zone: Europe/Stockholm
http:
  server_host: 127.0.0.1
  server_port: {port}
recorder:
  commit_interval: 0
mobile_app:
input_boolean:
  coffee:
    name: Coffee
input_button:
  feed:
    name: Feed the cat
script:
  coffee:
    alias: Coffee
    sequence:
      - action: input_boolean.turn_on
        target:
          entity_id: input_boolean.coffee
  evening:
    alias: Evening
    sequence:
      - choose:
          - conditions: "{{{{ true }}}}"
            sequence:
              - action: lock.unlock
                target:
                  entity_id: lock.front
"""


def _port() -> int:
    with socket.socket() as one:
        one.bind(("127.0.0.1", 0))
        return one.getsockname()[1]


def _phone(name: str, maker: str, model: str, user_id: str, push: str) -> dict:
    return {
        "app_data": {"push_token": name, "push_url": push}, "app_id": "x", "app_name": "Home Assistant",
        "app_version": "1", "device_id": name, "device_name": name, "manufacturer": maker, "model": model,
        "os_name": "OS", "os_version": "1", "supports_encryption": False, "webhook_id": f"hook-{name}", "user_id": user_id,
    }


@pytest.fixture(scope="module")
def home(tmp_path_factory):
    """A Home Assistant that runs, and a way to ask it something."""
    from aiohttp import web
    from homeassistant import block_async_io, bootstrap, runner

    folder = tmp_path_factory.mktemp("home")
    (folder / "configuration.yaml").write_text(CONFIG.format(port=_port()))
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    pushes: list[dict] = []

    async def take(request):
        body = await request.json()
        pushes.append(body)
        return web.json_response({"rateLimits": {
            "successful": 1, "errors": 0, "total": 1, "maximum": 500, "remaining": 1, "resetsAt": "2030-01-01T00:00:00Z",
        }}, status=201)

    async def start():
        app, port = web.Application(), _port()
        app.router.add_post("/push", take)
        server = web.AppRunner(app)
        await server.setup()
        await web.TCPSite(server, "127.0.0.1", port).start()
        # It may be turned on once in a process, and another file does it too.
        block_async_io.enable = lambda: None
        hass = await bootstrap.async_setup_hass(runner.RuntimeConfig(
            config_dir=str(folder), skip_pip=False, log_no_color=True, log_rotate_days=None,
        ))
        assert hass is not None and not hass.config.recovery_mode
        await hass.async_start()
        user = await hass.auth.async_create_user("Ann", group_ids=["system-users"])
        guest = await hass.auth.async_create_user("Guest", group_ids=[])
        for name, maker, model in (("ann", "Apple", "iPhone17,1"), ("bob", "Google", "Pixel 9"), ("pad", "Apple", "iPad14,1")):
            await hass.config_entries.flow.async_init(
                "mobile_app", context={"source": "registration"},
                data=_phone(name, maker, model, user.id, f"http://127.0.0.1:{port}/push"),
            )
        await hass.async_block_till_done()
        trackers = {
            entry.data["device_name"]: next(
                one.entity_id for one in _registry(hass).entities.values()
                if one.config_entry_id == entry.entry_id and one.domain == "device_tracker"
            )
            for entry in hass.config_entries.async_entries("mobile_app")
        }
        hass.states.async_set("person.ann", "home", {"device_trackers": [trackers["ann"], trackers["pad"]]})
        hass.states.async_set("person.bob", "home", {"device_trackers": [trackers["bob"], "device_tracker.router"]})
        hass.states.async_set("person.kid", "home", {"device_trackers": []})
        return hass, user, guest, trackers

    hass, user, guest, trackers = loop.run_until_complete(asyncio.wait_for(start(), 300))
    yield SimpleNamespace(
        hass=hass, run=loop.run_until_complete, pushes=pushes, user=user.id, guest=guest.id, trackers=trackers
    )
    loop.run_until_complete(hass.async_stop(force=True))


def _registry(hass):
    from homeassistant.helpers import entity_registry as er

    return er.async_get(hass)


def _written(home) -> None:
    from homeassistant.components.recorder import get_instance
    from homeassistant.components.recorder.tasks import SynchronizeTask

    async def wait():
        await home.hass.async_block_till_done()
        # A task of our own at the end of the line: the recorder's own wait does
        # not count an import it has begun and not finished.
        done = home.hass.loop.create_future()
        get_instance(home.hass).queue_task(SynchronizeTask(done))
        await asyncio.wait_for(done, 60)

    home.run(wait())


def _refused(home, asked, error) -> str:
    with pytest.raises(error) as err:
        home.run(asked)
    assert err.value.message
    return err.value.code


# ── a usual day ───────────────────────────────────────────────────────


def test_a_usual_day_from_the_statistics(home) -> None:
    from homeassistant.components.recorder.models import StatisticMeanType
    from homeassistant.components.recorder.statistics import async_import_statistics
    from homeassistant.util import dt as dt_util

    hass, meter = home.hass, "sensor.power_used"
    midnight, now = dt_util.start_of_local_day(), dt_util.now()
    first = dt_util.start_of_local_day(midnight.date() - timedelta(days=10)).astimezone(dt_util.UTC)
    rows, total, at = [], 100.0, first
    while at < now - timedelta(hours=1):
        total += 0.5
        rows.append({"start": at, "state": total, "sum": total - 100})
        at += timedelta(hours=1)
    hass.states.async_set(
        meter, str(total), {"state_class": "total_increasing", "device_class": "energy", "unit_of_measurement": "kWh"}
    )
    async_import_statistics(hass, {
        "statistic_id": meter, "source": "recorder", "name": None, "unit_of_measurement": "kWh", "unit_class": "energy",
        "has_sum": True, "mean_type": StatisticMeanType.NONE,
    }, rows)
    _written(home)
    reply = home.run(us.async_usual(hass, meter, None))
    whole_hours = (now - midnight).total_seconds() / 3600
    # The first day's first hour has nothing before it to count from.
    assert reply["days"] == 10 and reply["day"] == pytest.approx(12, abs=0.06)
    assert reply["by_now"] == pytest.approx(whole_hours / 2, abs=0.1)
    assert reply["today"] == pytest.approx(int(whole_hours) / 2, abs=0.51)


@pytest.mark.parametrize(("period", "rows"), [("day", 366), ("month", 13)])
def test_a_year_of_days_and_thirteen_months_come_in_full(home, period, rows) -> None:
    """The app asks for ``rows`` and as many minutes as these have. The window
    ends at 366 days, and the recorder starts at the first of the month."""
    from homeassistant.components.recorder.models import StatisticMeanType
    from homeassistant.components.recorder.statistics import async_import_statistics
    from homeassistant.util import dt as dt_util

    ss = importlib.import_module(f"{_PKG}.statistics_series")
    hass, meter = home.hass, "sensor.old_meter"
    midnight = dt_util.start_of_local_day()
    hass.states.async_set(meter, "1", {"state_class": "total_increasing", "device_class": "energy", "unit_of_measurement": "kWh"})
    async_import_statistics(hass, {
        "statistic_id": meter, "source": "recorder", "name": None, "unit_of_measurement": "kWh", "unit_class": "energy",
        "has_sum": True, "mean_type": StatisticMeanType.NONE,
    }, [
        {"start": dt_util.start_of_local_day(midnight.date() - timedelta(days=back)).astimezone(dt_util.UTC), "state": 500.0 - back, "sum": 500.0 - back}
        for back in range(430, -1, -1)
    ])
    _written(home)
    minutes = {"day": 1440, "month": 44640}[period] * rows
    wire, start = home.run(ss.async_statistics_read(hass, meter, minutes, period, "change", gaps=True, rows=rows))
    values = [float(one) for one in wire.split(",")]
    assert len(values) == rows and start is not None
    assert set(values) == {1.0} if period == "day" else all(28 <= one <= 31 for one in values[:-1])
    # Without it, as an older app asks.
    assert len(home.run(ss.async_statistics_read(hass, meter, minutes, period, "change"))[0].split(",")) == min(rows, 120)


def test_a_sensor_that_does_not_add_up_has_no_usual_day(home) -> None:
    home.hass.states.async_set("sensor.warm", "21", {"state_class": "measurement"})
    assert _refused(home, us.async_usual(home.hass, "sensor.warm", None), us.UsualError) == "no_meter"
    assert _refused(home, us.async_usual(home.hass, "sensor.warm", home.guest), us.UsualError) == "not_permitted"


def test_a_meter_with_no_statistics_yet_has_today_from_its_states(home) -> None:
    from homeassistant.util import dt as dt_util

    since = (dt_util.now() - dt_util.start_of_local_day()).total_seconds()
    for part, value in ((0.9, "5"), (0.5, "6.5"), (0.1, "7")):
        home.hass.states.async_set("sensor.new_meter", value, {"device_class": "water"}, timestamp=time.time() - since * part)
    _written(home)
    reply = home.run(us.async_usual(home.hass, "sensor.new_meter", None))
    assert (reply["today"], reply["days"], reply["day"]) == (pytest.approx(2.0), 0, 0)


def test_a_usual_day_by_the_half_hour(home, monkeypatch) -> None:
    from homeassistant.util import dt as dt_util

    hass, sugar, today = home.hass, "sensor.blood_sugar", dt_util.now().date()
    for back in range(5, 0, -1):
        start = dt_util.start_of_local_day(today - timedelta(days=back)).timestamp()
        # From six to noon, a reading every ten minutes.
        for minute in range(6 * 60, 12 * 60, 10):
            hass.states.async_set(sugar, str(100 + back + minute % 20 / 10), {"unit_of_measurement": "mg/dL"}, timestamp=start + minute * 60)
        hass.states.async_set(sugar, "unavailable", {}, timestamp=start + 12 * 3600)
    hass.states.async_set(sugar, "101", {"unit_of_measurement": "mg/dL"})
    _written(home)
    reads, make = [], ud.make
    monkeypatch.setattr(ud, "make", lambda *args: reads.append(args[1]) or make(*args))

    async def both():
        return await asyncio.gather(ud.async_usual_day(hass, sugar, None), ud.async_usual_day(hass, sugar, None))

    reply, again = home.run(both())
    assert reply == again == home.run(ud.async_usual_day(hass, sugar, None)) and reads == [today]
    assert reply["days"] == 5 and len(reply["slots"]) == 48
    assert {at for at, slot in enumerate(reply["slots"]) if slot} == set(range(12, 24))
    low, middle, high = reply["slots"][14]
    assert 101 <= low < middle < high <= 106 and middle == pytest.approx(103.5, abs=0.6)
    # The next day it is made again, and what went wrong is not kept.
    kept = hass.data[ud._KEPT]
    kept[sugar] = ((today - timedelta(days=1), "x"), kept[sugar][1])
    monkeypatch.setattr(ud, "make", lambda *args: 1 / 0)
    assert _refused(home, ud.async_usual_day(hass, sugar, None), us.UsualError) == "failed"
    monkeypatch.setattr(ud, "make", make)
    assert home.run(ud.async_usual_day(hass, sugar, None)) == reply
    assert _refused(home, ud.async_usual_day(hass, sugar, home.guest), us.UsualError) == "not_permitted"
    assert _refused(home, ud.async_usual_day(hass, "sensor.nothing", None), us.UsualError) == "not_found"


# ── prices from the actions ───────────────────────────────────────────


def _price_sensor(home, platform: str, unit: str, **attrs) -> str:
    owner = home.hass.config_entries.async_entries("mobile_app")[0]
    entry = _registry(home.hass).async_get_or_create("sensor", platform, f"{platform}-current", config_entry=owner)
    home.hass.states.async_set(entry.entity_id, "0.5", {"unit_of_measurement": unit, **attrs})
    return entry.entity_id


def _action(home, domain: str, name: str, answer) -> list[dict]:
    from homeassistant.core import SupportsResponse

    asked: list[dict] = []

    async def act(call):
        asked.append(dict(call.data))
        return answer(call.data)

    home.hass.services.async_register(domain, name, act, supports_response=SupportsResponse.ONLY)
    return asked


def test_nord_pool_s_action_counts_megawatt_hours(home) -> None:
    from homeassistant.util import dt as dt_util

    start = dt_util.start_of_local_day()

    def answer(data):
        on = dt_util.start_of_local_day(dt_util.parse_date(data["date"]))
        if on > start:
            raise RuntimeError("not yet")
        return {"SE3": [{"start": (on + timedelta(minutes=15 * n)).isoformat(), "end": "x", "price": 1000 + n} for n in range(96)]}

    asked = _action(home, "nordpool", "get_prices_for_date", answer)
    sensor = _price_sensor(home, "nordpool", "SEK/kWh")
    reply = home.run(pr.async_prices(home.hass, sensor, home.user))
    assert reply["unit"] == "SEK/kWh" and len(reply["prices"]) == 96
    assert reply["prices"][0] == [int(start.timestamp()), 1.0] and reply["prices"][-1][1] == 1.095
    assert len(asked) == 2
    # Kept: the next tile does not ask again.
    assert home.run(pr.async_prices(home.hass, sensor, None)) == reply and len(asked) == 2


def test_tibber_and_energyzero(home) -> None:
    from homeassistant.util import dt as dt_util

    start = dt_util.start_of_local_day()
    rows = [(start + timedelta(hours=n)).isoformat() for n in range(24)]
    _action(home, "tibber", "get_prices", lambda _: {"prices": {
        "Cabin": [{"start_time": at, "price": 9.0} for at in rows], "Home": [{"start_time": at, "price": 0.3} for at in rows],
    }})
    reply = home.run(pr.async_prices(home.hass, _price_sensor(home, "tibber", "NOK/kWh", app_nickname="Home"), None))
    assert len(reply["prices"]) == 24 and {price for _, price in reply["prices"]} == {0.3}
    asked = _action(home, "energyzero", "get_energy_prices", lambda data: {
        "prices": [{"timestamp": at, "price": 0.2} for at in rows if data["start"][:10] == at[:10]]
    })
    reply = home.run(pr.async_prices(home.hass, _price_sensor(home, "energyzero", "EUR/kWh"), None))
    assert len(reply["prices"]) == 24 and asked[0]["incl_vat"] is True


def test_a_sensor_with_no_list_has_no_prices(home) -> None:
    home.hass.states.async_set("sensor.tariff", "0.2", {"unit_of_measurement": "EUR/kWh"})
    assert _refused(home, pr.async_prices(home.hass, "sensor.tariff", None), pr.PricesError) == "no_prices"
    assert _refused(home, pr.async_prices(home.hass, "sensor.tariff", home.guest), pr.PricesError) == "not_permitted"


def test_which_prices_change_through_the_day(home) -> None:
    from homeassistant.util import dt as dt_util

    start = dt_util.start_of_local_day()

    def rows(*prices: float) -> list[dict]:
        return [{"start": (start + timedelta(hours=n)).isoformat(), "value": price} for n, price in enumerate(prices)]

    for entity_id, state, attrs, has in (
        ("sensor.by_hour", "0.2", {"raw_today": rows(*(0.1 + n / 100 for n in range(24)))}, True),
        # One price in every hour, a sensor with one price, a number somebody typed.
        ("sensor.flat", "0.2", {"raw_today": rows(*[0.2] * 24)}, False),
        ("sensor.tariff", "0.2", {}, False),
        ("input_number.tariff", "0.2", {}, False),
        # Nobody knows whether this one ever had any.
        ("sensor.gone", "unavailable", {}, False),
    ):
        home.hass.states.async_set(entity_id, state, {"unit_of_measurement": "EUR/kWh", **attrs})
        assert home.run(pr.async_has_hours(home.hass, entity_id)) is has, entity_id
    assert home.run(pr.async_has_hours(home.hass, "sensor.nothing")) is False


def test_prices_that_are_only_missing_now(home) -> None:
    """Just after a start, or while the service is away: the integration tells
    that there will be some."""

    def says(platform: str, unit: str, state: str) -> bool:
        sensor = _price_sensor(home, platform, unit)
        home.hass.states.async_set(sensor, state, {"unit_of_measurement": unit})
        return home.run(pr.async_has_hours(home.hass, sensor))

    assert says("entsoe", "EUR/kWh", "0.5") is False, "it is there and has no list"
    assert says("entsoe", "EUR/kWh", "unavailable") is True
    assert says("zonneplan_one", "EUR/m³", "unavailable") is False, "that is gas"
    assert says("octopus_energy", "GBP/kWh", "unavailable") is False, "it has flat tariffs too"
    assert says("easyenergy", "EUR/kWh", "0.5") is False, "no action to ask"
    _action(home, "easyenergy", "get_energy_usage_prices", lambda _: {})
    assert says("easyenergy", "EUR/kWh", "0.5") is True


def test_a_page_waits_only_so_long_for_the_prices(home, monkeypatch) -> None:
    from homeassistant.core import SupportsResponse

    async def slow(_call):
        await asyncio.sleep(30)

    home.hass.services.async_register("easyenergy", "get_energy_usage_prices", slow, supports_response=SupportsResponse.ONLY)
    monkeypatch.setitem(home.hass.data, pr._CACHE_KEY, {})
    monkeypatch.setattr(pr, "_HOURS_TIMEOUT_S", 0.05)
    sensor, began = _price_sensor(home, "easyenergy", "EUR/kWh"), time.monotonic()
    assert home.run(pr.async_has_hours(home.hass, sensor)) is True and time.monotonic() - began < 5


def test_a_ready_made_page_asks_for_the_price_its_tile_finds(home, monkeypatch) -> None:
    ready = importlib.import_module(f"{_PKG}.ready_page")
    price, attrs = "sensor.electricity_price", {"unit_of_measurement": "EUR/kWh"}
    rows = [{"id": price, "name": "Electricity Price", "area_id": None}]
    monkeypatch.setattr(ready, "_home", lambda _hass: (rows, {price: {"state": "0.2", "attributes": attrs}}))

    def asks(kind) -> frozenset[str]:
        return home.run(ready.async_hourly(home.hass, kind))

    home.hass.states.async_set(price, "0.2", attrs)
    assert asks("laundry") == frozenset()
    home.hass.states.async_set(price, "0.2", {**attrs, "today": [n / 100 for n in range(24)]})
    assert asks("laundry") == asks("sunpower") == {price}
    assert asks("home") == asks(None) == asks(["laundry"]) == frozenset()


# ── ringing a phone ────────────────────────────────────────────────────


@pytest.fixture
def rings(home):
    home.pushes.clear()
    home.hass.data.pop(ph._DATA_KEY, None)
    made = ph.phone_ring(home.hass)
    assert ph.phone_ring(home.hass) is made
    return made


def test_a_phone_rings_loud(home, rings) -> None:
    assert home.run(rings.async_ring("person.ann", home.user, None)) == {"sent": True}
    # Her phone, not her iPad.
    assert [push["push_token"] for push in home.pushes] == ["ann"]
    assert home.pushes[0]["data"]["push"] == {
        "interruption-level": "critical", "sound": {"name": "default", "critical": 1, "volume": 1.0}
    }
    home.pushes.clear()
    assert home.run(rings.async_ring(home.trackers["bob"], None, None)) == {"sent": True}
    assert home.pushes[0]["data"]["channel"] == "alarm_stream" and home.pushes[0]["data"]["ttl"] == 0
    home.pushes.clear()
    # The battery sensor the app itself made, and one another integration has
    # on the same device.
    registry = _registry(home.hass)
    tracker = registry.async_get(home.trackers["bob"])
    owner = home.hass.config_entries.async_get_entry(tracker.config_entry_id)
    for platform in ("mobile_app", "other"):
        one = registry.async_get_or_create(
            "sensor", platform, f"{platform}-battery", config_entry=owner, device_id=tracker.device_id,
            original_device_class="battery",
        )
        home.hass.states.async_set(one.entity_id, "15", {"device_class": "battery"})
        assert home.run(rings.async_ring(one.entity_id, None, None)) == {"sent": True}
    assert [push["push_token"] for push in home.pushes] == ["bob", "bob"]


def test_a_phone_that_cannot_be_reached(home, rings) -> None:
    home.hass.states.async_set("sensor.remote_battery", "15", {"device_class": "battery"})
    for entity in ("sensor.remote_battery", "person.kid"):
        assert home.run(rings.async_ring(entity, None, None)) == {"sent": False}
    assert _refused(home, rings.async_ring("person.ann", home.guest, None), ph.RingError) == "not_permitted"
    assert _refused(home, rings.async_ring("light.a", None, None), ph.RingError) == "invalid"
    assert home.pushes == []


# ── when a sensor said the same again ─────────────────────────────────


def test_a_sensor_that_says_the_same_and_one_that_stops(home) -> None:
    hass, now, unit = home.hass, time.time(), {"unit_of_measurement": "mg/dL"}
    heard = []
    stop = hass.bus.async_listen("state_changed", lambda event: heard.append(event.data["entity_id"]))
    # Both are 112 for half an hour. One says so every five minutes, the other
    # said it twice and no more.
    for minute in range(30, -1, -5):
        hass.states.async_set("sensor.sugar_steady", "112", unit, timestamp=now - minute * 60)
        if minute >= 25:
            hass.states.async_set("sensor.sugar_stopped", "112", unit, timestamp=now - minute * 60)
    home.run(hass.async_block_till_done())
    stop()
    # Nothing tells of a repeat, so no delta can.
    assert sorted(heard) == ["sensor.sugar_steady", "sensor.sugar_stopped"]
    both = ["sensor.sugar_steady", "sensor.sugar_stopped"]
    assert all(hass.states.get(one).last_updated.timestamp() == pytest.approx(now - 1800, abs=0.01) for one in both)
    reply = home.run(rp.async_reported(hass, both, None))["reported"]
    assert reply[both[0]] == {"at": pytest.approx(now, abs=0.01), "changed": pytest.approx(now - 1800, abs=0.01)}
    assert reply[both[1]] == {"at": pytest.approx(now - 1500, abs=0.01), "changed": pytest.approx(now - 1800, abs=0.01)}
    # Another number begins again.
    hass.states.async_set(both[0], "113", unit)
    [new] = home.run(rp.async_reported(hass, both[:1], None))["reported"].values()
    assert new["at"] == new["changed"] and new["changed"] >= now - 1
    assert home.run(rp.async_reported(hass, both, home.guest)) == {"reported": {}}


# ── a script and a button at a time ───────────────────────────────────


def test_what_a_script_really_does(home) -> None:
    assert not un.opens_in(home.hass, "script.coffee") and not un.opens_in(home.hass, "input_button.feed")
    assert un.opens_in(home.hass, "script.evening")


def test_a_script_and_a_button_run_at_their_time(home) -> None:
    hass = home.hass
    timers = ta.TimedActions(hass, ta.HassHooks(hass))
    with pytest.raises(ta.TimedActionError):
        home.run(timers.async_start("script.evening", None, "run", None, until=time.time() + 7200))
    before = hass.states.get("input_button.feed").state

    async def both():
        for entity, end in (("script.coffee", "run"), ("input_button.feed", "press")):
            await timers.async_start(entity, None, end, None, until=time.time() + 7200)
            await timers.async_change(entity, None, end="now")
        await hass.async_block_till_done()

    home.run(both())
    assert hass.states.get("input_boolean.coffee").state == "on"
    assert hass.states.get("input_button.feed").state != before and timers.snapshot() == {}
    timers.async_shutdown()


# ── the signed ops ────────────────────────────────────────────────────


def test_each_op_answers_and_refuses_signed(home) -> None:
    from homeassistant.core import Context

    ops = importlib.import_module(f"{_PKG}.wa_v2_views")._OP_HANDLERS
    timers = ta.TimedActions(home.hass, ta.HassHooks(home.hass))

    def ask(op: str, user: str | None = None, **payload) -> tuple[int, dict]:
        return home.run(ops[op](SimpleNamespace(
            hass=home.hass, payload=payload, user_id=user, new_context=Context,
            domain_data=SimpleNamespace(timed_actions=timers), signed_json=lambda body, status=200: (status, body),
        )))

    home.hass.states.async_set("person.walker", "not_home")
    assert ask("usual_get", entity_id="sensor.power_used")[1]["days"] == 10
    assert ask("usual_day_get", entity_id="person.walker")[1] == {"ok": True, "entity_id": "person.walker", "days": 0, "slots": [None] * 48}
    assert ask("prices_get", entity_id="sensor.nordpool_nordpool_current")[1]["unit"] == "SEK/kWh"
    assert set(ask("reported_get", entity_ids=["person.kid", "sensor.nothing"])[1]["reported"]) == {"person.kid"}
    assert ask("reported_get", entity_id="person.kid") == (400, {"ok": False, "error": "invalid", "message": "entity_ids is a list of entities"})
    assert ask("phone_ring", entity_id="person.kid") == (200, {"ok": True, "sent": False})
    # Refused is never a 404, which would read as an op that is not there.
    for op, payload in (
        ("usual_get", {"entity_id": "sensor.nothing"}),
        ("usual_day_get", {"entity_id": "sensor.nothing"}),
        ("prices_get", {"entity_id": "sensor.tariff"}), ("phone_ring", {"entity_id": "person.nobody"}),
    ):
        status, body = ask(op, **payload)
        assert status == 409 and body["ok"] is False and body["error"] and body["message"]
        assert ask(op, home.guest, **{**payload, "entity_id": "person.ann", "entity_ids": ["person.ann"]})[0] in (400, 409)
    home.hass.states.async_set("media_player.den", "playing", {"supported_features": 4 | 4096, "volume_level": 0.4})
    assert ask("timed_action_start", entity_id="media_player.den", minutes=30, end="off", softer=True)[0] == 200
    assert timers._timers["media_player.den"].softer is True
    timers.async_shutdown()
