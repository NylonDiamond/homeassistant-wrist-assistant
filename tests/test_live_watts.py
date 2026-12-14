"""Unit tests for Live watts (``live_watts.py``).

The pure part needs nothing from Home Assistant, so it is loaded on its own.
Covered: the link rule (one switch and one meter, a power strip's outlets
and its one total meter, name matches, energy on its own, what never
counts), the rounding, reading a state, the wake rule (10% and 2 W, the
0.5 W crossing, the 10 s limit and the look again after it), ``watts`` for a
device, the chart's slots and how a meter's rise is read.
"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import pytest

_PATH = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "live_watts.py"


@pytest.fixture(scope="module")
def lw():
    spec = importlib.util.spec_from_file_location("wa_live_watts_test", _PATH)
    module = importlib.util.module_from_spec(spec)
    sys.modules["wa_live_watts_test"] = module
    spec.loader.exec_module(module)
    yield module
    sys.modules.pop("wa_live_watts_test", None)


def row(entity_id, name=None, *, device_class=None, unit=None, category=None, disabled=False, own_name=None):
    return {
        "entity_id": entity_id,
        "name": name,
        "own_name": own_name,
        "device_class": device_class,
        "unit": unit,
        "category": category,
        "disabled": disabled,
    }


def power(entity_id, name=None, unit="W", **kw):
    return row(entity_id, name, device_class="power", unit=unit, **kw)


def energy(entity_id, name=None, unit="kWh", **kw):
    return row(entity_id, name, device_class="energy", unit=unit, **kw)


# ── links ─────────────────────────────────────────────────────────────


def test_one_switch_and_one_meter_link_whatever_their_names(lw) -> None:
    rows = [
        row("switch.coffee", "Coffee maker"),
        power("sensor.plug_a1_w", "Plug A1 current consumption"),
        energy("sensor.plug_a1_total", "Plug A1 total"),
        row("sensor.plug_a1_v", "Voltage", device_class="voltage", unit="V"),
    ]
    assert lw.pick_links("switch.coffee", rows, "Plug A1") == ("sensor.plug_a1_w", "sensor.plug_a1_total")


def test_a_setting_switch_does_not_make_two_switches(lw) -> None:
    rows = [
        row("switch.kettle", "Kettle"),
        row("switch.kettle_child_lock", "Kettle child lock", category="config"),
        row("light.kettle_led", "Kettle LED", category="config"),
        power("sensor.meter", "Meter"),
    ]
    assert lw.pick_links("switch.kettle", rows, "Kettle").power == "sensor.meter"


def test_a_switch_shown_as_a_light_is_not_a_second_outlet(lw) -> None:
    # Jesse's SL60W: a Kasa plug, its switch also shown as a light
    # ("Change device type"), and a meter he renamed "NAS Wattage".
    rows = [
        row("switch.kasa_five_metered", "SL60W"),
        {**row("light.metered_switch", "SL60W"), "platform": "switch_as_x"},
        row("switch.metered_plug_led", "Metered Switch LED", category="config"),
        power("sensor.metered_plug_current_consumption", "NAS Wattage"),
        energy("sensor.metered_plug_today_s_consumption", "Metered Switch Today's consumption"),
    ]
    link = lw.pick_links("switch.kasa_five_metered", rows, "Metered Switch")
    assert link.power == "sensor.metered_plug_current_consumption"
    assert lw.pick_links("light.metered_switch", rows, "Metered Switch").power == link.power


def test_a_meter_in_watts_spelled_out_links(lw) -> None:
    rows = [row("switch.outlet", "Outlet"), power("sensor.watts", "Outlet Watts", unit="Watts")]
    assert lw.pick_links("switch.outlet", rows, "Outlet").power == "sensor.watts"
    assert lw.watts_of("12.4", "Watts") == 12


def test_two_outlets_and_one_total_meter_link_neither(lw) -> None:
    rows = [
        row("switch.strip_outlet_1", "Strip Outlet 1"),
        row("switch.strip_outlet_2", "Strip Outlet 2"),
        power("sensor.strip_power", "Strip Power"),
        energy("sensor.strip_energy", "Strip Energy"),
    ]
    for outlet in ("switch.strip_outlet_1", "switch.strip_outlet_2"):
        assert lw.pick_links(outlet, rows, "Strip") == (None, None)


def test_a_power_strip_links_each_outlet_by_name(lw) -> None:
    rows = [
        row("switch.strip", "Strip"),
        row("switch.strip_outlet_1", "Strip Outlet 1"),
        row("switch.strip_outlet_10", "Strip Outlet 10"),
        power("sensor.strip_power", "Strip Power"),
        power("sensor.strip_outlet_1_power", "Strip Outlet 1 Power"),
        power("sensor.strip_outlet_10_power", "Strip Outlet 10 Power"),
        energy("sensor.strip_outlet_1_energy", "Strip Outlet 1 Energy"),
    ]
    one = lw.pick_links("switch.strip_outlet_1", rows, "Strip")
    assert one == ("sensor.strip_outlet_1_power", "sensor.strip_outlet_1_energy")
    # "Outlet 10" is not "Outlet 1" with more after a word break.
    assert lw.pick_links("switch.strip_outlet_10", rows, "Strip") == ("sensor.strip_outlet_10_power", None)
    # The strip's own switch takes the closest name: the total.
    assert lw.pick_links("switch.strip", rows, "Strip").power == "sensor.strip_power"


def test_names_match_without_the_device_name_and_by_object_id(lw) -> None:
    rows = [
        row("switch.left", "Desk plug Left", own_name="Left"),
        row("switch.right", "Desk plug Right", own_name="Right"),
        power("sensor.desk_plug_left_power", "Left power"),
        power("sensor.right_power", None),
    ]
    assert lw.pick_links("switch.left", rows, "Desk plug").power == "sensor.desk_plug_left_power"
    assert lw.pick_links("switch.right", rows, "Desk plug").power == "sensor.right_power"


def test_one_switch_with_two_meters_links_by_name(lw) -> None:
    rows = [
        row("switch.heater", "Heater"),
        power("sensor.heater_power", "Heater power"),
        power("sensor.mains_power", "Mains power"),
    ]
    assert lw.pick_links("switch.heater", rows, None).power == "sensor.heater_power"
    rows[1] = power("sensor.something", "Something")
    assert lw.pick_links("switch.heater", rows, None).power is None


def test_what_never_links(lw) -> None:
    rows = [
        row("switch.plug", "Plug"),
        power("sensor.off", "Plug power", disabled=True),
        power("sensor.va", "Plug power", unit="VA"),
        row("sensor.factor", "Plug power factor", device_class="power_factor", unit="%"),
        energy("sensor.gas", "Plug energy", unit="m³"),
    ]
    assert lw.pick_links("switch.plug", rows, None) == (None, None)
    # A sensor is never linked to itself, nor a domain that is not a switch.
    assert lw.pick_links("sensor.va", rows, None) == (None, None)
    # A disabled switch, or one not in the rows, links to nothing.
    rows = [row("switch.plug", "Plug", disabled=True), power("sensor.p", "Plug power")]
    assert lw.pick_links("switch.plug", rows, None) == (None, None)
    assert lw.pick_links("switch.other", rows, None) == (None, None)


def test_kw_and_wh_meters_link(lw) -> None:
    rows = [row("fan.attic", "Attic fan"), power("sensor.p", "P", unit="kW"), energy("sensor.e", "E", unit="Wh")]
    assert lw.pick_links("fan.attic", rows, None) == ("sensor.p", "sensor.e")


# ── numbers ───────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("raw", "rounded"),
    [
        (0, 0.0),
        (0.04, 0.0),
        (0.05, 0.1),
        (4.25, 4.3),
        (9.94, 9.9),
        (9.96, 10.0),
        (10.4, 10),
        (10.5, 11),
        (479.6, 480),
        (999.4, 999),
        (999.6, 1000),
        (1234, 1230),
        (1235, 1240),
        (2999.9, 3000),
        (-3.33, -3.3),
        (-1504, -1500),
    ],
)
def test_rounding(lw, raw, rounded) -> None:
    value = lw.round_watts(raw)
    assert value == rounded
    assert isinstance(value, float) == (abs(raw) < 10)


def test_reading_a_state(lw) -> None:
    assert lw.watts_of("480.2", "W") == 480
    assert lw.watts_of("1.234", "kW") == 1230
    assert lw.watts_of("0.0042", "kW") == 4.2
    for state, unit in (("unavailable", "W"), ("unknown", "W"), ("", "W"), ("nan", "W"), ("12", "VA"), ("12", None)):
        assert lw.watts_of(state, unit) is None


# ── the wake ──────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("last", "new", "wakes"),
    [
        (480, 480, False),
        (480, 520, False),  # 40 W is under 10%
        (480, 530, True),  # 50 W is 10% and over 2 W
        (480, 430, True),
        (10, 11, False),  # 10% but under 2 W
        (10, 12, True),
        (3.0, 4.9, False),  # under 2 W
        (3.0, 5.0, True),
        (0.0, 0.4, False),
        (0.0, 0.5, True),  # off to running
        (0.4, 0.6, True),
        (0.6, 0.4, True),  # running to idle
        (1.2, 0.3, True),
        (None, 0.0, True),  # nothing sent before
        (480, None, False),  # gone: no wake, the next reply leaves it out
    ],
)
def test_wake_rule(lw, last, new, wakes) -> None:
    assert lw.should_wake(last, new) is wakes


def test_one_wake_per_ten_seconds(lw) -> None:
    gate = lw.WattsGate()
    gate.note_sent("w", {"switch.a": 100}, ["switch.a", "switch.b"])
    assert gate.consider("w", "switch.a", 105, 0.0) is None
    assert gate.consider("w", "switch.a", 200, 0.0) == lw.WAKE
    assert gate.due == {"w"}
    # Owed a reply already: nothing more to do.
    assert gate.consider("w", "switch.a", 300, 1.0) is None
    gate.note_sent("w", {"switch.a": 300}, ["switch.a", "switch.b"])
    assert gate.due == set()
    # Within 10 s of the wake: held back until next_at.
    assert gate.consider("w", "switch.b", 50, 4.0) == lw.HOLD
    assert gate.next_at("w") == 10.0
    assert gate.consider("w", "switch.b", 50, 10.0) == lw.WAKE
    # Other devices have their own limit.
    gate.note_sent("x", {}, ["switch.b"])
    assert gate.consider("x", "switch.b", 50, 10.5) == lw.WAKE


def test_a_reply_carries_a_held_back_change(lw) -> None:
    gate = lw.WattsGate()
    gate.note_sent("w", {"switch.a": 0.0}, ["switch.a"])
    assert gate.consider("w", "switch.a", 60, 0.0) == lw.WAKE
    gate.note_sent("w", {"switch.a": 60}, ["switch.a"])
    assert gate.consider("w", "switch.a", 120, 3.0) == lw.HOLD
    # A reply for something else carried 120 before the limit was up.
    gate.note_sent("w", {"switch.a": 120}, ["switch.a"])
    assert gate.consider("w", "switch.a", 120, 10.0) is None


class _Handle:
    def __init__(self, loop, when, cb, args) -> None:
        self.loop, self.when, self.cb, self.args = loop, when, cb, args
        self.cancelled = False

    def cancel(self) -> None:
        self.cancelled = True


class _Loop:
    def __init__(self) -> None:
        self.now = 0.0
        self.handles: list[_Handle] = []

    def time(self) -> float:
        return self.now

    def call_at(self, when, cb, *args):
        handle = _Handle(self, when, cb, args)
        self.handles.append(handle)
        return handle

    def run_until(self, when: float) -> None:
        self.now = when
        for handle in list(self.handles):
            if handle.when <= when and not handle.cancelled:
                self.handles.remove(handle)
                handle.cb(*handle.args)


class _State:
    def __init__(self, state, unit="W") -> None:
        self.state = state
        self.attributes = {"unit_of_measurement": unit}


class _States(dict):
    def get(self, key):
        return dict.get(self, key)


class _Bus:
    def async_listen(self, _event, _cb):
        return lambda: None


class _Hass:
    def __init__(self) -> None:
        self.loop = _Loop()
        self.states = _States()
        self.bus = _Bus()


def _live(lw, sessions):
    hass = _Hass()
    live = lw.LiveWatts(hass)
    woken: list[str] = []
    live.bind(lambda: sessions.items(), woken.append)
    live.async_start()
    live._remember("switch.tv", lw.Link("sensor.tv_power", None))
    live._remember("switch.lamp", lw.Link(None, "sensor.lamp_energy"))
    return hass, live, woken


def test_watts_for_a_device(lw) -> None:
    sessions = {"w": {"switch.tv", "switch.lamp", "light.hall"}, "x": {"light.hall"}}
    hass, live, _ = _live(lw, sessions)
    live._remember("light.hall", lw.Link(None, None))
    hass.states["sensor.tv_power"] = _State("0.123", "kW")
    assert live.watts_for("w", sessions["w"]) == {"switch.tv": 123}
    hass.states["sensor.tv_power"] = _State("unavailable")
    assert live.watts_for("w", sessions["w"]) == {}
    # No linked entity: no key at all.
    assert live.watts_for("x", sessions["x"]) is None


def test_a_meter_wakes_only_its_switch_s_devices(lw) -> None:
    sessions = {"w": {"switch.tv"}, "x": {"switch.lamp"}}
    hass, live, woken = _live(lw, sessions)
    hass.states["sensor.tv_power"] = _State("100")
    live.watts_for("w", sessions["w"])
    live.note_state("sensor.tv_power", _State("105"))
    assert woken == []
    live.note_state("sensor.tv_power", _State("150"))
    assert woken == ["w"]
    assert live.wake_due("w") and not live.wake_due("x")
    # Other sensors, and other domains, are not looked at.
    live.note_state("sensor.lamp_energy", _State("1"))
    live.note_state("switch.tv", _State("on"))
    assert woken == ["w"]


def test_a_held_back_change_goes_when_the_limit_is_up(lw) -> None:
    sessions = {"w": {"switch.tv"}}
    hass, live, woken = _live(lw, sessions)
    hass.states["sensor.tv_power"] = _State("100")
    live.watts_for("w", sessions["w"])
    hass.loop.now = 1.0
    hass.states["sensor.tv_power"] = _State("300")
    live.note_state("sensor.tv_power", hass.states["sensor.tv_power"])
    assert woken == ["w"]
    live.watts_for("w", sessions["w"])  # the woken poll's reply
    hass.loop.now = 3.0
    hass.states["sensor.tv_power"] = _State("0")
    live.note_state("sensor.tv_power", hass.states["sensor.tv_power"])
    assert woken == ["w"]
    assert [handle.when for handle in hass.loop.handles] == [11.0]
    hass.loop.run_until(11.0)
    assert woken == ["w", "w"]


def test_a_registry_change_links_again(lw) -> None:
    sessions = {"w": {"switch.tv"}}
    hass, live, woken = _live(lw, sessions)
    hass.states["sensor.tv_power"] = _State("100")
    live.watts_for("w", sessions["w"])
    live._entity_registry_updated(type("E", (), {"data": {"entity_id": "sensor.tv_power"}})())
    assert live._by_power == {}
    # The next reading links the subscribed switches again (here by hand,
    # since this Home Assistant has no registries).
    live._make_link = lambda entity_id: lw.Link("sensor.tv_power", None) if entity_id == "switch.tv" else lw.Link(None, None)
    live.note_state("sensor.tv_power", _State("400"))
    assert woken == ["w"]
    # A camera's registry change keeps the links.
    live._entity_registry_updated(type("E", (), {"data": {"entity_id": "camera.door"}})())
    assert "sensor.tv_power" in live._by_power


def test_forget_drops_the_marks_and_the_timer(lw) -> None:
    sessions = {"w": {"switch.tv"}}
    hass, live, _woken = _live(lw, sessions)
    hass.states["sensor.tv_power"] = _State("100")
    live.watts_for("w", sessions["w"])
    live.note_state("sensor.tv_power", _State("300"))
    live.watts_for("w", sessions["w"])
    live.note_state("sensor.tv_power", _State("0"))
    handle = hass.loop.handles[0]
    live.forget("w")
    assert handle.cancelled and "w" not in live.gate.sent and not live.wake_due("w")


def test_nothing_before_start(lw) -> None:
    live = lw.LiveWatts(_Hass())
    assert live.watts_for("w", {"switch.tv"}) is None
    live.note_state("sensor.tv_power", _State("5"))


# ── power_get's numbers ───────────────────────────────────────────────


def test_slots_leave_out_what_has_no_reading(lw) -> None:
    # bucket_series dropped the first 45 slots and gave None for one offline.
    series = lw.slot_series([4.26, None, 1234.0], 1_000_000.0)
    assert series == [[1_000_000 + 45 * 1800, 4.3], [1_000_000 + 47 * 1800, 1230]]


def test_a_meter_s_rise(lw) -> None:
    assert lw.energy_increase([]) is None
    assert lw.energy_increase([12.0]) == 0.0
    assert lw.energy_increase([12.0, 12.5, 13.25]) == pytest.approx(1.25)
    # A small dip is noise; the rise after it is not counted twice.
    assert lw.energy_increase([12.0, 11.9, 12.5]) == pytest.approx(0.5)
    # A reset to zero counts what came after it.
    assert lw.energy_increase([12.0, 13.0, 0.0, 0.4]) == pytest.approx(1.4)
