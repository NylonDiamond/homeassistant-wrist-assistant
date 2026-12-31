"""Unit tests for Home Check (``home_check.py``, app repo
``docs/home_check_plan_2026-12.md``).

The pure rules are loaded on their own; the ops run against a small stand-in
for Home Assistant, with the modules they import stubbed. Covered: the
battery rule (20%, the days left fit, not falling, phones left out), the
offline rule (an hour, a TV after a day, gone after 7 days, restored), the
updates, the backup states, the hides (a week, a new battery, forever, undo),
the count, the job steps and the admin only restart.
"""

from __future__ import annotations

import asyncio
import sys
import time
import types
from datetime import UTC, datetime
from typing import Any

import pytest
from device_lookup_loader import load_beside

NOW = 1_765_650_000.0
HOUR = 3600.0
DAY = 86400.0


@pytest.fixture(scope="module")
def hc():
    return load_beside("home_check")


# ── batteries ─────────────────────────────────────────────────────────


def test_battery_reading(hc) -> None:
    attrs = {"device_class": "battery", "unit_of_measurement": "%"}
    assert hc.battery_reading("sensor", "12", attrs) == {"level": 12.0, "low": True}
    assert hc.battery_reading("sensor", "20", attrs) == {"level": 20.0, "low": True}
    assert hc.battery_reading("sensor", "21", attrs) == {"level": 21.0, "low": False}
    # No state yet, not a battery, not in %.
    assert hc.battery_reading("sensor", "unknown", attrs) is None
    assert hc.battery_reading("sensor", "unavailable", attrs) is None
    assert hc.battery_reading("sensor", "12", {"device_class": "humidity", "unit_of_measurement": "%"}) is None
    assert hc.battery_reading("sensor", "3.1", {"device_class": "battery", "unit_of_measurement": "V"}) is None
    # A binary battery sensor is low when on, with no level.
    assert hc.battery_reading("binary_sensor", "on", {"device_class": "battery"}) == {"level": None, "low": True}
    assert hc.battery_reading("binary_sensor", "off", {"device_class": "battery"}) == {"level": None, "low": False}


def test_phones_tablets_and_laptops_are_left_out(hc) -> None:
    assert hc.is_portable("mobile_app", ["Kitchen"])
    for name in ("iPhone 17 Pro", "Jesse's iPad", "Pixel 9", "Galaxy S25", "MacBook Air", "Work laptop"):
        assert hc.is_portable("zha", [name]), name
    assert not hc.is_portable("zha", ["Door Two", None, "Aqara door sensor"])


def falling(start_level: float, per_day: float, days: int, end: float = NOW) -> list[tuple[float, float]]:
    hours = days * 24
    return [(end - (hours - i) * HOUR, start_level - per_day * i / 24) for i in range(hours + 1)]


def test_days_left_from_a_straight_line(hc) -> None:
    # 2 points a day: 40% left is 20 days.
    points = falling(60, 2.0, 10)
    assert hc.days_left(points, 40.0, NOW) == 20
    # The current level is what is left.
    assert hc.days_left(points, 10.0, NOW) == 5


def test_days_left_needs_a_falling_level(hc) -> None:
    flat = [(NOW - i * HOUR, 80.0) for i in range(200)]
    assert hc.days_left(flat, 80.0, NOW) is None
    rising = [(NOW - i * HOUR, 50.0 - i * 0.05) for i in range(200)]
    assert hc.days_left(rising, 60.0, NOW) is None
    # Too few points, or too short a span.
    assert hc.days_left(falling(60, 2.0, 10)[:10], 40.0, NOW) is None
    assert hc.days_left(falling(60, 2.0, 1), 40.0, NOW) is None
    # More than a year away says nothing.
    assert hc.days_left(falling(90, 0.1, 10), 89.0, NOW) is None


def test_days_left_reads_the_last_60_days_after_the_last_new_battery(hc) -> None:
    old = falling(100, 10.0, 8, end=NOW - 70 * DAY)
    assert hc.days_left(old, 50.0, NOW) is None
    # An old battery that fell fast, then a new one that falls slowly.
    before = falling(40, 5.0, 6, end=NOW - 10 * DAY)
    after = falling(100, 1.0, 10)
    assert hc.days_left(before + after, 90.0, NOW) == 90


def test_hourly_means(hc) -> None:
    samples = [(NOW, 10.0), (NOW + 60, 20.0), (NOW + HOUR, 30.0)]
    hour = (NOW // HOUR) * HOUR
    assert hc.hourly_means(samples) == [(hour, 15.0), (hour + HOUR, 30.0)]


def test_battery_counts(hc) -> None:
    assert hc.battery_counts(20.0, True, None)
    assert hc.battery_counts(None, True, None)
    assert not hc.battery_counts(21.0, False, None)
    assert hc.battery_counts(60.0, False, 14)
    assert not hc.battery_counts(60.0, False, 15)
    assert not hc.battery_counts(None, False, None)


# ── offline ───────────────────────────────────────────────────────────


def test_offline_after_an_hour(hc) -> None:
    gone_at = NOW - 2 * HOUR
    assert hc.device_offline([("unavailable", gone_at, False), ("unavailable", NOW - 3 * HOUR, False)], NOW, False) == (
        "offline",
        gone_at,
    )
    # One still answers: not offline.
    assert hc.device_offline([("unavailable", gone_at, False), ("on", gone_at, False)], NOW, False)[0] == "ok"
    # Under an hour: waiting.
    assert hc.device_offline([("unavailable", NOW - 30 * 60, False)], NOW, False) == ("waiting", NOW - 30 * 60)


def test_a_tv_after_a_day(hc) -> None:
    states = [("unavailable", NOW - 5 * HOUR, False)]
    assert hc.device_offline(states, NOW, True)[0] == "waiting"
    assert hc.device_offline([("unavailable", NOW - 25 * HOUR, False)], NOW, True)[0] == "offline"
    assert hc.is_slow_device(["Living Room"], tv=True)
    for name in ("Bedroom TV", "Gaming PC", "Mac mini", "Office computer", "MacBook Pro"):
        assert hc.is_slow_device([name], tv=False), name
    assert not hc.is_slow_device(["Hue color big 3", "Machine room"], tv=False)


def test_gone_after_7_days(hc) -> None:
    assert hc.device_offline([("unavailable", NOW - 8 * DAY, False)], NOW, False)[0] == "gone"
    assert hc.device_offline([("unavailable", NOW - 6 * DAY, False)], NOW, False)[0] == "offline"


def test_restored_entities_never_count(hc) -> None:
    assert hc.device_offline([("unavailable", NOW - 2 * DAY, True)], NOW, False)[0] == "ok"
    assert hc.device_offline([], NOW, False)[0] == "ok"
    # A restored one beside a real one: only the real one decides.
    assert hc.device_offline([("unavailable", NOW - 2 * DAY, True), ("on", NOW, False)], NOW, False)[0] == "ok"
    assert hc.device_offline([("unavailable", NOW - 2 * DAY, True), ("unavailable", NOW - 2 * HOUR, False)], NOW, False)[
        0
    ] == "offline"


# ── updates ───────────────────────────────────────────────────────────


UPDATE = {
    "friendly_name": "HouseLit update",
    "title": "HouseLit",
    "installed_version": "3.0.0",
    "latest_version": "3.2.0-beta.3",
    "release_summary": None,
    "release_url": "https://example.com/r",
    "in_progress": False,
    "update_percentage": None,
    "supported_features": 1 | 4,
}


def test_update_rows(hc) -> None:
    row = hc.update_row("update.houselit_update", "on", UPDATE, False)
    assert row == {
        "entity_id": "update.houselit_update",
        "name": "HouseLit",
        "installed": "3.0.0",
        "latest": "3.2.0-beta.3",
        "summary": None,
        "url": "https://example.com/r",
        "can_backup": False,
        "in_progress": False,
        "percent": None,
        "needs_restart": False,
    }
    # Off (up to date, or the version skipped) is no row.
    assert hc.update_row("update.houselit_update", "off", UPDATE, False) is None
    # The name without a title drops the word update.
    row = hc.update_row("update.hub", "on", {"friendly_name": "Hub Firmware", "supported_features": 8}, False)
    assert row["name"] == "Hub" and row["can_backup"] is True
    # Running, with a percent.
    row = hc.update_row("update.hub", "on", {"in_progress": True, "update_percentage": 42}, False)
    assert row["in_progress"] is True and row["percent"] == 42.0


def test_an_update_that_waits_for_a_restart(hc) -> None:
    issues = [("marketplace", "restart_required_123456_v3.2.0"), ("hue", "x")]
    assert hc.needs_restart("marketplace", "123456", issues)
    assert hc.needs_restart("hacs", "123456", [("hacs", "restart_required_123456_v3.2.0")])
    assert not hc.needs_restart("marketplace", "1234", issues)
    assert not hc.needs_restart("hassio", "123456", issues)
    row = hc.update_row("update.houselit_update", "off", {**UPDATE, "installed_version": "3.2.0-beta.3"}, True)
    assert row["needs_restart"] is True


def test_the_marketplace_set_of_what_waits(hc) -> None:
    assert hc.marketplace_waits("marketplace", "123456", {"9", "123456"})
    assert hc.marketplace_waits("marketplace", "123456", frozenset({"123456"}))
    assert not hc.marketplace_waits("marketplace", "1234", {"123456"})
    # HACS has the same ids, and its own repairs.
    for platform in ("hacs", "hassio", None, 5):
        assert not hc.marketplace_waits(platform, "123456", {"123456"})
    for unique_id in (None, 123456, ["123456"]):
        assert not hc.marketplace_waits("marketplace", unique_id, {"123456", 123456, None})
    # Home Assistant may put anything there one day.
    for waiting in (None, set(), {123456}, {None}, {("123456",)}, ["123456"], {"123456": True}, "123456", 123456, True, object()):
        assert hc.marketplace_waits("marketplace", "123456", waiting) is False


# ── backup ────────────────────────────────────────────────────────────


def status(hc, **kw: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        "present": True,
        "configured": True,
        "last_attempted": int(NOW - DAY),
        "last_completed": int(NOW - DAY),
        "size": 1717986918,
        "next_at": int(NOW + 6 * DAY),
        "running": False,
        "now": NOW,
    }
    return hc.backup_status(**{**base, **kw})


def test_backup_ok(hc) -> None:
    assert status(hc) == {
        "state": "ok",
        "counts": False,
        "last": int(NOW - DAY),
        "last_ok": True,
        "next": int(NOW + 6 * DAY),
        "size": 1717986918,
        "running": False,
    }


def test_backup_old_failed_none_running(hc) -> None:
    old = status(hc, last_attempted=int(NOW - 9 * DAY), last_completed=int(NOW - 9 * DAY))
    assert (old["state"], old["counts"], old["last_ok"]) == ("old", True, True)
    failed = status(hc, last_attempted=int(NOW - HOUR))
    assert (failed["state"], failed["counts"], failed["last"], failed["last_ok"], failed["size"]) == (
        "failed",
        True,
        int(NOW - HOUR),
        False,
        None,
    )
    never = status(hc, last_attempted=None, last_completed=None, size=None)
    assert (never["state"], never["counts"], never["last"]) == ("old", True, None)
    none = status(hc, present=False)
    assert (none["state"], none["counts"], none["last"], none["next"]) == ("none", False, None, None)
    unset = status(hc, configured=False, last_attempted=None, last_completed=None)
    assert (unset["state"], unset["counts"]) == ("none", False)
    running = status(hc, running=True)
    assert (running["state"], running["counts"], running["running"]) == ("running", False, True)
    assert status(hc, running=True, last_attempted=int(NOW - HOUR))["counts"] is True


# ── hides ─────────────────────────────────────────────────────────────


def test_a_week_runs_out(hc) -> None:
    hides = hc.apply_hide({}, "device:abc", "week", None, "Plug", NOW)
    assert hides == {"device:abc": {"how": "week", "name": "Plug", "until": NOW + 7 * DAY}}
    assert hc.prune_hides(hides, NOW + 6 * DAY, lambda key: None) == hides
    assert hc.prune_hides(hides, NOW + 7 * DAY + 1, lambda key: None) == {}


def test_a_new_battery_ends_above_20(hc) -> None:
    hides = hc.apply_hide({}, "sensor.door_two_battery", "battery", None, "Door Two", NOW)
    assert hc.prune_hides(hides, NOW + 30 * DAY, lambda key: {"level": 15.0, "low": True}) == hides
    assert hc.prune_hides(hides, NOW, lambda key: {"level": 20.0, "low": True}) == hides
    assert hc.prune_hides(hides, NOW, lambda key: {"level": 100.0, "low": False}) == {}
    # A binary battery sensor that is no longer low.
    assert hc.prune_hides(hides, NOW, lambda key: {"level": None, "low": False}) == {}
    # Not read now: kept.
    assert hc.prune_hides(hides, NOW, lambda key: None) == hides


def test_forever_and_undo(hc) -> None:
    hides = hc.apply_hide({}, "device:ghi", "forever", None, "Old plug", NOW)
    assert hc.prune_hides(hides, NOW + 999 * DAY, lambda key: None) == hides
    assert hc.apply_hide(hides, "device:ghi", None, True, None, NOW) == {}
    # Undo of a row not hidden changes nothing.
    assert hc.apply_hide(hides, "device:other", None, True, None, NOW) == hides


def test_bad_hides_are_refused(hc) -> None:
    for key, how, off in (
        ("", "week", None),
        (None, "week", None),
        ("x" * 301, "week", None),
        ("device:a", "month", None),
        ("device:a", "battery", None),
        ("device:a", "week", "yes"),
    ):
        with pytest.raises(hc.HomeCheckError) as err:
            hc.apply_hide({}, key, how, off, None, NOW)
        assert err.value.code == "invalid"


# ── the check ─────────────────────────────────────────────────────────


def rows() -> dict[str, Any]:
    return {
        "batteries": [
            {"key": "sensor.a", "entity_id": "sensor.a", "name": "A", "area": None, "level": 18, "days_left": None},
            {"key": "sensor.b", "entity_id": "sensor.b", "name": "B", "area": "Office", "level": 2, "days_left": None},
            {"key": "sensor.c", "entity_id": "sensor.c", "name": "C", "area": None, "level": 40, "days_left": 9},
        ],
        "offline": [
            {"key": "device:abc", "device_id": "abc", "name": "Hue", "area": "Living Room", "since": int(NOW - 3 * HOUR)},
            {"key": "device:xyz", "device_id": "xyz", "name": "Plug", "area": None, "since": int(NOW - 2 * HOUR)},
        ],
        "waiting": ["device:w1", "device:w2"],
        "gone": [{"key": "device:def", "device_id": "def", "name": "Old", "area": None, "since": int(NOW - 9 * DAY)}],
        "updates": [hc_update()],
    }


def hc_update() -> dict[str, Any]:
    return {"entity_id": "update.houselit_update", "name": "HouseLit", "needs_restart": False}


def test_count_and_order(hc) -> None:
    backup = status(hc, last_attempted=int(NOW - HOUR))
    check = hc.build_check(**rows(), backup=backup, hides={}, job=None, admin=True, now=NOW)
    assert [r["key"] for r in check["batteries"]] == ["sensor.b", "sensor.c", "sensor.a"]
    assert [r["key"] for r in check["offline"]] == ["device:xyz", "device:abc"]
    assert check["offline_waiting"] == 2
    assert check["count"] == 3 + 2 + 1 + 1
    assert check["hidden"] == [] and check["job"] is None and check["admin"] is True
    assert set(check) == {
        "count", "batteries", "offline", "offline_waiting", "offline_gone", "updates", "backup", "hidden", "job", "admin",
    }


def test_hidden_rows_leave_the_count(hc) -> None:
    hides = {
        "sensor.b": {"how": "battery", "name": "B"},
        "device:abc": {"how": "week", "name": "Hue", "until": NOW + DAY},
        "device:def": {"how": "forever", "name": "Old"},
        "device:w1": {"how": "forever", "name": "W1"},
        "device:gone": {"how": "week", "name": "Ran out", "until": NOW - 1},
    }
    check = hc.build_check(**rows(), backup=status(hc), hides=hides, job=None, admin=False, now=NOW)
    assert [r["key"] for r in check["batteries"]] == ["sensor.c", "sensor.a"]
    assert [r["key"] for r in check["offline"]] == ["device:xyz"]
    assert check["offline_gone"] == [] and check["offline_waiting"] == 1
    assert check["count"] == 2 + 1 + 1
    assert check["hidden"] == [
        {"key": "sensor.b", "name": "B", "how": "battery"},
        {"key": "device:abc", "name": "Hue", "how": "week"},
        {"key": "device:def", "name": "Old", "how": "forever"},
        {"key": "device:w1", "name": "W1", "how": "forever"},
    ]


def test_job_public(hc) -> None:
    assert hc.job_public(None, 10.0) is None
    assert hc.job_public({"kind": "install", "entity_id": "update.x", "step": "install", "ended": None}, 42.0) == {
        "kind": "install",
        "entity_id": "update.x",
        "step": "install",
        "percent": 42.0,
    }
    assert hc.job_public({"kind": "backup", "step": "backup"}, 42.0) == {"kind": "backup", "step": "backup"}
    assert hc.job_public({"kind": "backup", "step": "failed", "error": "backup_failed"}, None) == {
        "kind": "backup",
        "step": "failed",
        "error": "backup_failed",
    }


# ── on a stand-in Home Assistant ──────────────────────────────────────


class _HomeAssistantError(Exception):
    pass


class _Store:
    saved: Any = None

    def __init__(self, hass: Any, version: int, key: str) -> None:
        pass

    async def async_load(self) -> Any:
        return None

    async def async_save(self, data: Any) -> None:
        _Store.saved = data


class _State:
    def __init__(self, entity_id: str, state: str, attributes: dict[str, Any], since: float) -> None:
        self.entity_id = entity_id
        self.state = state
        self.attributes = attributes
        self.last_changed = datetime.fromtimestamp(since, UTC)


class _States:
    def __init__(self) -> None:
        self.table: dict[str, _State] = {}

    def get(self, entity_id: str) -> _State | None:
        return self.table.get(entity_id)

    def async_all(self, domain: str) -> list[_State]:
        return [s for key, s in self.table.items() if key.startswith(f"{domain}.")]


class _Manager:
    def __init__(self) -> None:
        self.state = "idle"
        now = time.time()
        self.config = types.SimpleNamespace(
            data=types.SimpleNamespace(
                automatic_backups_configured=True,
                last_attempted_automatic_backup=datetime.fromtimestamp(now - DAY, UTC),
                last_completed_automatic_backup=datetime.fromtimestamp(now - DAY, UTC),
                last_completed_automatic_backup_size=1717986918,
                schedule=types.SimpleNamespace(next_automatic_backup=datetime.fromtimestamp(now + 6 * DAY, UTC)),
            )
        )
        self.last_action_event: Any = None
        # What a backup ends as.
        self.ends = "completed"


class _Services:
    def __init__(self, hass: _Hass) -> None:
        self.hass = hass
        self.calls: list[tuple[str, str, dict[str, Any]]] = []
        self.fail: set[str] = set()

    def has_service(self, domain: str, service: str) -> bool:
        return (domain, service) in {("backup", "create_automatic")}

    async def async_call(self, domain: str, service: str, data: dict[str, Any], blocking: bool, context: Any) -> None:
        self.calls.append((domain, service, data))
        if f"{domain}.{service}" in self.fail:
            raise _HomeAssistantError("refused")
        if domain == "backup":
            manager = self.hass.manager
            manager.state = "create_backup"

            async def finish() -> None:
                await asyncio.sleep(0.02)
                manager.last_action_event = types.SimpleNamespace(state=manager.ends)
                manager.state = "idle"

            self.hass.async_create_task(finish())
            return
        if domain == "update" and service == "install":
            await asyncio.sleep(0.02)
            self.hass.states.table[data["entity_id"]].state = "off"


class _User:
    def __init__(self, user_id: str, admin: bool) -> None:
        self.id = user_id
        self.is_admin = admin
        self.is_active = True
        self.permissions = types.SimpleNamespace(check_entity=lambda entity_id, policy: True)


class _Hass:
    def __init__(self) -> None:
        self.data: dict[str, Any] = {}
        self.states = _States()
        self.services = _Services(self)
        self.config = types.SimpleNamespace(components={"backup"})
        self.manager = _Manager()
        users = {"admin": _User("admin", True), "kid": _User("kid", False)}

        async def get_user(user_id: str) -> Any:
            return users.get(user_id)

        self.auth = types.SimpleNamespace(async_get_user=get_user)

    def async_create_task(self, coro: Any, name: str | None = None) -> asyncio.Task:
        return asyncio.get_running_loop().create_task(coro, name=name)


class _Entry:
    def __init__(self, entity_id: str, device_id: str | None = None, platform: str = "zha", unique_id: str = "u") -> None:
        self.entity_id = entity_id
        self.device_id = device_id
        self.area_id = None
        self.platform = platform
        self.unique_id = unique_id
        self.disabled_by = None
        self.hidden_by = None
        self.device_class = None
        self.original_device_class = None


@pytest.fixture
def stubbed(hc):
    saved = dict(sys.modules)
    world: dict[str, Any] = {"entries": [], "devices": {}, "issues": {}, "hass": None}

    def stub(name: str, **attrs: object) -> None:
        module = sys.modules.get(name) or types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)
        sys.modules[name] = module

    def manager(hass: _Hass) -> Any:
        return hass.manager

    stub("homeassistant")
    stub("homeassistant.auth")
    stub("homeassistant.auth.permissions")
    stub("homeassistant.auth.permissions.const", POLICY_CONTROL="control", POLICY_READ="read")
    stub("homeassistant.components")
    stub("homeassistant.components.backup", async_get_manager=manager)
    stub("homeassistant.helpers")
    stub("homeassistant.helpers.storage", Store=_Store)
    stub(
        "homeassistant.helpers.entity_registry",
        async_get=lambda hass: types.SimpleNamespace(entities={e.entity_id: e for e in world["entries"]}),
    )
    stub(
        "homeassistant.helpers.device_registry",
        async_get=lambda hass: types.SimpleNamespace(async_get=world["devices"].get),
    )
    stub(
        "homeassistant.helpers.area_registry",
        async_get=lambda hass: types.SimpleNamespace(
            async_get_area=lambda area_id: types.SimpleNamespace(name={"office": "Office"}.get(area_id, area_id))
        ),
    )
    stub(
        "homeassistant.helpers.issue_registry",
        async_get=lambda hass: types.SimpleNamespace(issues=world["issues"]),
    )
    hc.BACKUP_POLL_S = 0.01
    yield world
    hc.BACKUP_POLL_S = 2.0
    for key in list(sys.modules):
        if key not in saved:
            del sys.modules[key]
    sys.modules.update(saved)


def device(name: str, model: str | None = None, area: str | None = None) -> Any:
    return types.SimpleNamespace(name=name, name_by_user=None, model=model, area_id=area, disabled_by=None)


def home(world: dict[str, Any]) -> _Hass:
    """A small house, its times counted back from the real clock (the ops
    read it)."""
    hass = _Hass()
    now = time.time()

    def put(entity_id: str, state: str, attributes: dict[str, Any], ago: float = DAY, **entry: Any) -> None:
        hass.states.table[entity_id] = _State(entity_id, state, attributes, now - ago)
        world["entries"].append(_Entry(entity_id, **entry))

    world["devices"].update(
        {
            "door": device("Door Two", area="office"),
            "phone": device("Jesse's phone", model="iPhone 17 Pro"),
            "hue": device("Hue color big 3", area="office"),
            "tv": device("Living Room"),
        }
    )
    pct = {"device_class": "battery", "unit_of_measurement": "%"}
    put("sensor.door_two_battery", "2", {**pct, "friendly_name": "Door Two Battery"}, device_id="door")
    put("sensor.phone_battery", "5", {**pct, "friendly_name": "Phone Battery"}, device_id="phone")
    put("sensor.app_battery", "5", {**pct, "friendly_name": "App battery"}, platform="mobile_app")
    put("sensor.remote_battery", "60", {**pct, "friendly_name": "Remote battery"})
    put("light.hue", "unavailable", {"friendly_name": "Hue"}, ago=3 * HOUR, device_id="hue")
    put("media_player.tv", "unavailable", {"device_class": "tv"}, ago=3 * HOUR, device_id="tv")
    put("update.houselit_update", "on", dict(UPDATE), platform="marketplace", unique_id="123")
    world["hass"] = hass
    return hass


def run(coro: Any) -> Any:
    return asyncio.run(coro)


def test_the_check_on_a_house(hc, stubbed, monkeypatch) -> None:
    hass = home(stubbed)

    async def points(hass: Any, entity_ids: list[str]) -> dict[str, list[tuple[float, float]]]:
        now = hc.time.time()
        return {"sensor.remote_battery": falling(80, 2.0, 10, end=now)}

    monkeypatch.setattr(hc, "_async_points", points)
    check = run(hc.async_home_check_get(hass, "admin"))
    # The remote has 30 days left: not yet. Phones are left out.
    assert [(r["name"], r["area"], r["level"], r["days_left"]) for r in check["batteries"]] == [
        ("Door Two", "Office", 2, None),
    ]
    assert [r["name"] for r in check["offline"]] == ["Hue color big 3"]
    assert check["offline_waiting"] == 1
    assert [r["name"] for r in check["updates"]] == ["HouseLit"]
    assert (check["backup"]["state"], check["backup"]["counts"], check["backup"]["size"]) == ("ok", False, 1717986918)
    assert check["admin"] is True


def test_a_soon_empty_battery_counts(hc, stubbed, monkeypatch) -> None:
    hass = home(stubbed)

    async def points(hass: Any, entity_ids: list[str]) -> dict[str, list[tuple[float, float]]]:
        now = hc.time.time()
        return {"sensor.remote_battery": falling(90, 5.0, 6, end=now)}

    monkeypatch.setattr(hc, "_async_points", points)
    check = run(hc.async_home_check_get(hass, "admin"))
    assert [(r["key"], r["days_left"]) for r in check["batteries"]] == [
        ("sensor.door_two_battery", None),
        ("sensor.remote_battery", 12),
    ]


def test_hide_and_undo_through_the_op(hc, stubbed) -> None:
    hass = home(stubbed)
    check = run(hc.async_home_check_hide(hass, {"key": "device:hue", "how": "week"}, "kid"))
    assert check["offline"] == []
    assert check["hidden"] == [{"key": "device:hue", "name": "Hue color big 3", "how": "week"}]
    assert _Store.saved["hides"]["kid"]["device:hue"]["how"] == "week"
    # Another person still sees it.
    assert [r["key"] for r in run(hc.async_home_check_get(hass, "admin"))["offline"]] == ["device:hue"]
    check = run(hc.async_home_check_hide(hass, {"key": "device:hue", "off": True}, "kid"))
    assert [r["key"] for r in check["offline"]] == ["device:hue"] and check["hidden"] == []


def test_a_new_battery_through_the_op(hc, stubbed) -> None:
    hass = home(stubbed)
    check = run(hc.async_home_check_hide(hass, {"key": "sensor.door_two_battery", "how": "battery"}, "admin"))
    assert check["batteries"] == []
    hass.states.table["sensor.door_two_battery"].state = "100"
    check = run(hc.async_home_check_get(hass, "admin"))
    assert check["hidden"] == []
    # It runs down again: it counts again.
    hass.states.table["sensor.door_two_battery"].state = "10"
    assert [r["key"] for r in run(hc.async_home_check_get(hass, "admin"))["batteries"]] == ["sensor.door_two_battery"]


def test_a_finished_update_asks_for_a_restart(hc, stubbed) -> None:
    hass = home(stubbed)
    hass.states.table["update.houselit_update"].state = "off"
    assert run(hc.async_home_check_get(hass, "admin"))["updates"] == []
    stubbed["issues"][("marketplace", "restart_required_123_v3.2.0-beta.3")] = types.SimpleNamespace(active=True)
    updates = run(hc.async_home_check_get(hass, "admin"))["updates"]
    assert [(u["entity_id"], u["needs_restart"]) for u in updates] == [("update.houselit_update", True)]


REPAIR = ("marketplace", "restart_required_123_v3.2.0-beta.3")


@pytest.mark.parametrize(
    ("repair", "data", "waits"),
    [
        (True, {}, True),
        (False, {"marketplace_pending_restart": {"123"}}, True),
        (True, {"marketplace_pending_restart": {"123"}}, True),
        (True, {"marketplace_pending_restart": set()}, True),
        (True, {"marketplace_pending_restart": 5}, True),
        (False, {}, False),
        (False, {"marketplace_pending_restart": set()}, False),
        (False, {"marketplace_pending_restart": {"456"}}, False),
        (False, {"marketplace_pending_restart": {123, None}}, False),
        (False, {"marketplace_pending_restart": None}, False),
        (False, {"marketplace_pending_restart": ["123"]}, False),
        (False, {"marketplace_pending_restart": object()}, False),
    ],
)
def test_where_a_finished_update_waits(hc, stubbed, repair: bool, data: dict[str, Any], waits: bool) -> None:
    hass = home(stubbed)
    hass.data.update(data)
    if repair:
        stubbed["issues"][REPAIR] = types.SimpleNamespace(active=True)
    # An update that is still on offer is the same row wherever something waits.
    (offered,) = run(hc.async_home_check_get(hass, "admin"))["updates"]
    assert offered["needs_restart"] is False
    hass.states.table["update.houselit_update"].state = "off"
    updates = run(hc.async_home_check_get(hass, "admin"))["updates"]
    assert updates == ([{**offered, "needs_restart": True}] if waits else [])


def run_job(hc, hass: _Hass, start: Any) -> list[dict[str, Any] | None]:
    """Starts a job and reads the job in the check until it ends."""

    async def go() -> list[dict[str, Any] | None]:
        seen = [(await start())["job"]]
        task = hass.data[hc.DATA_KEY].task
        await task
        seen.append((await hc.async_home_check_get(hass, "admin"))["job"])
        return seen

    return run(go())


def test_install_with_its_own_backup(hc, stubbed) -> None:
    hass = home(stubbed)
    hass.states.table["update.houselit_update"].attributes["supported_features"] = 1 | 8
    seen = run_job(
        hc, hass, lambda: hc.async_home_check_install(hass, {"entity_id": "update.houselit_update", "backup": True}, "admin", None)
    )
    assert seen == [
        {"kind": "install", "entity_id": "update.houselit_update", "step": "install"},
        {"kind": "install", "entity_id": "update.houselit_update", "step": "done"},
    ]
    assert hass.services.calls == [("update", "install", {"entity_id": "update.houselit_update", "backup": True})]


def test_back_up_first_then_install(hc, stubbed) -> None:
    hass = home(stubbed)
    seen = run_job(
        hc, hass, lambda: hc.async_home_check_install(hass, {"entity_id": "update.houselit_update", "backup": True}, "admin", None)
    )
    assert [job["step"] for job in seen] == ["backup", "done"]
    assert hass.services.calls == [
        ("backup", "create_automatic", {}),
        ("update", "install", {"entity_id": "update.houselit_update"}),
    ]


def test_a_failed_backup_never_installs(hc, stubbed) -> None:
    hass = home(stubbed)
    hass.manager.ends = "failed"
    seen = run_job(
        hc, hass, lambda: hc.async_home_check_install(hass, {"entity_id": "update.houselit_update", "backup": True}, "admin", None)
    )
    assert seen[-1] == {"kind": "install", "entity_id": "update.houselit_update", "step": "failed", "error": "backup_failed"}
    assert [c[:2] for c in hass.services.calls] == [("backup", "create_automatic")]


def test_install_without_backup_and_a_failed_install(hc, stubbed) -> None:
    hass = home(stubbed)
    hass.services.fail.add("update.install")
    seen = run_job(
        hc, hass, lambda: hc.async_home_check_install(hass, {"entity_id": "update.houselit_update", "backup": False}, "admin", None)
    )
    assert [job["step"] for job in seen] == ["install", "failed"]
    assert seen[-1]["error"] == "install_failed"


def test_back_up_now(hc, stubbed) -> None:
    hass = home(stubbed)
    seen = run_job(hc, hass, lambda: hc.async_home_check_backup(hass, "admin", None))
    assert seen == [{"kind": "backup", "step": "backup"}, {"kind": "backup", "step": "done"}]


def test_one_job_at_a_time(hc, stubbed) -> None:
    hass = home(stubbed)

    async def go() -> str:
        await hc.async_home_check_backup(hass, "admin", None)
        try:
            await hc.async_home_check_install(hass, {"entity_id": "update.houselit_update", "backup": False}, "admin", None)
        except hc.HomeCheckError as err:
            return err.code
        finally:
            await hass.data[hc.DATA_KEY].task
        return "ran"

    assert run(go()) == "busy"


def test_a_finished_job_leaves_the_check(hc, stubbed, monkeypatch) -> None:
    hass = home(stubbed)
    run_job(hc, hass, lambda: hc.async_home_check_backup(hass, "admin", None))
    later = hc.time.time() + hc.JOB_KEEP_S + 1
    monkeypatch.setattr(hc.time, "time", lambda: later)
    assert run(hc.async_home_check_get(hass, "admin"))["job"] is None


def test_backups_need_an_admin_and_a_backup(hc, stubbed) -> None:
    hass = home(stubbed)
    with pytest.raises(hc.HomeCheckError) as err:
        run(hc.async_home_check_backup(hass, "kid", None))
    assert err.value.code == "not_admin"
    hass.config.components = set()
    with pytest.raises(hc.HomeCheckError) as err:
        run(hc.async_home_check_backup(hass, "admin", None))
    assert err.value.code == "no_backup"
    assert run(hc.async_home_check_get(hass, "admin"))["backup"]["state"] == "none"


def test_bad_installs_are_refused(hc, stubbed) -> None:
    hass = home(stubbed)
    for payload, code in (
        ({"entity_id": "light.hue", "backup": False}, "invalid"),
        ({"entity_id": "update.nothing", "backup": False}, "not_found"),
        ({"entity_id": "update.houselit_update", "backup": "yes"}, "invalid"),
    ):
        with pytest.raises(hc.HomeCheckError) as err:
            run(hc.async_home_check_install(hass, payload, "admin", None))
        assert err.value.code == code, payload


def test_skip_and_clear(hc, stubbed) -> None:
    hass = home(stubbed)
    run(hc.async_home_check_skip(hass, {"entity_id": "update.houselit_update"}, "admin", None))
    run(hc.async_home_check_skip(hass, {"entity_id": "update.houselit_update", "off": True}, "admin", None))
    assert hass.services.calls == [
        ("update", "skip", {"entity_id": "update.houselit_update"}),
        ("update", "clear_skipped", {"entity_id": "update.houselit_update"}),
    ]


def test_restart_is_for_an_admin(hc, stubbed) -> None:
    hass = home(stubbed)
    with pytest.raises(hc.HomeCheckError) as err:
        run(hc.async_home_check_restart(hass, "kid", None))
    assert err.value.code == "not_admin"
    with pytest.raises(hc.HomeCheckError) as err:
        run(hc.async_home_check_restart(hass, None, None))
    assert err.value.code == "not_admin"

    async def go() -> dict[str, Any]:
        reply = await hc.async_home_check_restart(hass, "admin", None)
        await asyncio.sleep(0)
        return reply

    assert run(go()) == {}
    assert hass.services.calls == [("homeassistant", "restart", {})]
