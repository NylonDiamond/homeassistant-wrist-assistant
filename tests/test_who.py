"""Who uses each iPhone and watch, and the PIN (``who.py``)."""

from __future__ import annotations

import asyncio
import contextlib
import importlib
import json
import sys
import types
from pathlib import Path

import pytest
from test_http_actions_store import FakeStore

_PKG = "wa_who_pkg"
_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
PHONE, KID_PHONE, WATCH, PAD, DROID = "phone", "kid-phone", "watch", "pad", "droid"
MOM, KID = "user-mom", "user-kid"


def _stub(name: str, **attrs) -> None:
    module = types.ModuleType(name)
    module.__dict__.update(attrs)
    sys.modules[name] = module


def _marker(*_args, **_kwargs):
    return lambda handler: handler


@contextlib.contextmanager
def _loaded():
    saved = dict(sys.modules)
    FakeStore.files, FakeStore.writes, FakeStore.unreadable, FakeStore.deferred = {}, [], set(), False
    try:
        socket = types.SimpleNamespace(websocket_command=_marker, require_admin=lambda f: f, async_response=lambda f: f)
        for name, attrs in {
            "voluptuous": {"Required": lambda key: key, "Optional": lambda key: key, "Any": lambda *one: one},
            "homeassistant": {}, "homeassistant.components": {"websocket_api": socket}, "homeassistant.helpers": {},
            "homeassistant.helpers.storage": {"Store": FakeStore},
            "homeassistant.core": {"HomeAssistant": object, "callback": lambda f: f},
        }.items():
            _stub(name, **attrs)
        registry = types.SimpleNamespace(async_get=lambda _hass: None)
        sys.modules["homeassistant.helpers"].device_registry = registry
        sys.modules["homeassistant.helpers.device_registry"] = registry
        pkg = types.ModuleType(_PKG)
        pkg.__path__ = [str(_DIR)]
        sys.modules[_PKG] = pkg
        # Only what these tests ask of two big modules.
        _stub(f"{_PKG}.watch_config_store", WatchConfigStoreError=type("WatchConfigStoreError", (Exception,), {}))
        _stub(f"{_PKG}.device_lookup", paired_device_name=lambda _reg, entry, _id: entry.device_name)
        yield importlib.import_module(f"{_PKG}.who")
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


class Secrets(dict):
    @property
    def all_watch_ids(self):
        return list(self)


class Pages:
    """What the watch config store is asked here."""

    def __init__(self) -> None:
        self.of = {
            device: [{"page_id": f"P{n}", "name": name, "hidden": hidden} for n, (name, hidden) in enumerate([("Home", False), ("Kids", False), ("Cameras", False), ("Guests", True)])]
            for device in (PHONE, KID_PHONE, WATCH)
        }
        self.held: set[tuple[str, str]] = {(KID_PHONE, "pages")}
        self.document: dict = {"pages": []}

    def device_pages(self, device_id):
        return self.of.get(device_id, [])

    def holds_no_record(self, device_id, kind):
        return (device_id, kind) not in self.held

    def get(self, device_id, _kind):
        return types.SimpleNamespace(document=self.document)


class Home:
    def __init__(self, who) -> None:
        self.who = who
        self.now, self.clock = 1_000_000.0, 50.0
        self.secrets = Secrets({
            device: types.SimpleNamespace(device_kind=kind, platform=platform, form=form, device_name=name, user_id=MOM)
            for device, kind, platform, form, name in (
                (PHONE, "iphone", "ios", None, "iPhone"), (KID_PHONE, "iphone", "ios", None, "iPhone"), (WATCH, "watch", "watchos", None, "Sam's Watch"),
                (PAD, "iphone", "ios", "ipad", "iPad"), (DROID, "iphone", "android", None, "Pixel"),
            )
        })
        self.pages = Pages()
        self.users = {MOM: types.SimpleNamespace(is_active=True, is_admin=True), KID: types.SimpleNamespace(is_active=True, is_admin=False)}

        async def get_user(user_id):
            return self.users.get(user_id)

        async def in_executor(work, *args):
            await asyncio.sleep(0)
            return work(*args)

        self.data = types.SimpleNamespace(widget_secret_store=self.secrets, watch_config_store=self.pages, timed_actions=None, pair_request_store=None)
        self.hass = types.SimpleNamespace(data={"wrist_assistant": self.data}, auth=types.SimpleNamespace(async_get_user=get_user), async_add_executor_job=in_executor, async_create_task=asyncio.run)
        self.book = self.load()

    def load(self):
        book = self.who.WhoBook(self.hass, lambda: self.now, lambda: self.clock)
        asyncio.run(book.async_load())
        self.data.who = self.book = book
        return book

    def set(self, device=KID_PHONE, way=None, pages=None, opens_doors=None):
        asyncio.run(self.book.async_set(device, way, pages, opens_doors))

    def pages_changed(self, device=KID_PHONE, kind="pages"):
        self.book.pages_changed(types.SimpleNamespace(owner_watch_id=device, kind=kind))

    def pin(self, pin):
        asyncio.run(self.book.async_set_pin(pin))

    def call(self, op: str, device: str, body: dict | None = None, user: str = MOM):
        ctx = types.SimpleNamespace(
            hass=self.hass, domain_data=self.data, watch_id=device, user_id=user, payload=body or {},
            signed_json=lambda reply, status=200: types.SimpleNamespace(status=status, body=json.loads(json.dumps(reply))),
        )
        return asyncio.run(getattr(self.who, f"op_{op}")(ctx))

    def row(self, device: str, asker: str = PHONE) -> dict:
        return next(row for row in self.call("who_get", asker).body["devices"] if row["id"] == device)


@pytest.fixture
def home(monkeypatch):
    with _loaded() as who:
        monkeypatch.setattr(who, "ROUNDS", 10)
        # What a lock is, is pad_doors.py's own test.
        monkeypatch.setattr(who.WhoBook, "_gate", lambda _self, _device: who.who_gate.Gate(lambda one: one.startswith("lock.")))
        yield Home(who)


UNLOCK = {"domain": "lock", "service": "unlock", "entity_id": "lock.front"}
LIGHT = {"domain": "light", "service": "turn_on", "entity_id": "light.a"}


# ── the list ──────────────────────────────────────────────────────────


def test_the_list_has_iphones_and_watches_only_with_their_pages(home) -> None:
    reply = home.call("who_get", PHONE)
    assert reply.status == 200 and reply.body["may_set"] is True and reply.body["pin"] is False
    assert [row["id"] for row in reply.body["devices"]] == [PHONE, KID_PHONE, WATCH]
    assert reply.body["devices"][0] == {
        "id": PHONE, "name": "iPhone", "kind": "iphone", "is_me": True, "way": "everyone", "pages": None, "opens_doors": True, "knows": False,
        "open": ["P0", "P1", "P2", "P3"],
        "choices": [{"id": "P0", "name": "Home", "hidden": False}, {"id": "P1", "name": "Kids", "hidden": False}, {"id": "P2", "name": "Cameras", "hidden": False}, {"id": "P3", "name": "Guests", "hidden": True}],
    }


def test_two_devices_of_one_name_are_told_apart_by_id(home) -> None:
    home.set(KID_PHONE, "kids")
    assert home.row(PHONE)["way"] == "everyone" and home.row(KID_PHONE)["way"] == "kids"
    assert not home.book.stops(PHONE, "service", UNLOCK) and home.book.stops(KID_PHONE, "service", UNLOCK)


def test_first_pages_and_picked_pages(home) -> None:
    home.set(way="kids")
    assert home.row(KID_PHONE)["pages"] is None and home.row(KID_PHONE)["open"] == ["P1"]
    home.set(way="guest")
    assert home.row(KID_PHONE)["open"] == ["P0", "P3"]
    home.set(pages=["P2", "P2", "gone"])
    assert home.row(KID_PHONE)["open"] == ["P2"] and home.row(KID_PHONE)["pages"] == ["P2", "gone"]
    # None ticked, or a hidden one only: the first page stays in the bar.
    home.set(pages=[])
    assert home.row(KID_PHONE)["open"] == ["P0"]
    home.set(pages=["P3"])
    assert home.row(KID_PHONE)["open"] == ["P3", "P0"]


def test_a_page_under_a_new_name_stays_and_one_that_comes_back_is_open_again(home) -> None:
    home.set(way="kids", pages=["P2"])
    home.pages.of[KID_PHONE][2]["name"] = "Yard"
    assert home.row(KID_PHONE)["open"] == ["P2"]
    gone = home.pages.of[KID_PHONE].pop(2)
    assert home.row(KID_PHONE)["open"] == ["P0"]
    home.pages.of[KID_PHONE].append(gone)
    assert home.row(KID_PHONE)["open"] == ["P2"]


def test_a_first_page_stays_open_under_a_new_name(home) -> None:
    home.set(way="kids")
    told = []
    home.book.async_add_listener(lambda: told.append(1))
    home.pages.of[KID_PHONE][1]["name"] = "Zoe"
    home.pages_changed()
    # Nothing to tell: the phone has its id, and nobody picked.
    assert told == [] and home.row(KID_PHONE)["pages"] is None
    for _ in range(2):
        assert home.row(KID_PHONE)["open"] == ["P1"] and home.book.wire(KID_PHONE)["pages"] == ["P1"]
        home.load()


def test_a_page_with_the_name_that_is_made_later_is_found(home) -> None:
    kids = home.pages.of[KID_PHONE].pop(1)
    home.set(way="kids")
    assert home.row(KID_PHONE)["open"] == ["P0"] and home.book.wire(KID_PHONE)["pages"] is None
    told = []
    home.book.async_add_listener(lambda: told.append(home.book.wire(KID_PHONE)["pages"]))
    home.pages.of[KID_PHONE].append(kids)
    home.pages_changed(kind="menus")
    home.pages_changed(WATCH)
    assert told == []
    home.pages_changed()
    kids["name"] = "Zoe"
    home.pages.of[KID_PHONE].append({"page_id": "P9", "name": " chores ", "hidden": False})
    home.pages_changed()
    assert told == [["P1"], ["P1", "P9"]] and home.load().wire(KID_PHONE)["pages"] == ["P1", "P9"]
    # Once somebody picked, a name opens nothing more.
    home.set(pages=["P2"])
    home.pages.of[KID_PHONE].append({"page_id": "P10", "name": "Kids", "hidden": False})
    home.pages_changed()
    assert home.row(KID_PHONE)["open"] == ["P2"]


def test_each_way_keeps_its_own_pages(home) -> None:
    home.set(way="kids", pages=["P2"], opens_doors=True)
    home.set(way="guest")
    assert home.row(KID_PHONE)["pages"] is None and home.row(KID_PHONE)["opens_doors"] is False
    home.set(way="everyone")
    assert home.row(KID_PHONE)["opens_doors"] is True
    home.set(way="kids")
    assert home.row(KID_PHONE)["pages"] == ["P2"] and home.row(KID_PHONE)["opens_doors"] is True


def test_two_parents_at_once_do_not_undo_each_other(home) -> None:
    home.set(way="kids")

    async def both():
        await asyncio.gather(home.book.async_set(KID_PHONE, None, ["P2"], None), home.book.async_set(KID_PHONE, None, None, True))

    asyncio.run(both())
    row = home.row(KID_PHONE)
    assert row["pages"] == ["P2"] and row["opens_doors"] is True


def test_a_pick_for_a_child_does_not_land_on_a_guest(home) -> None:
    home.set(way="kids")
    home.set(way="guest")
    for change in ({"pages": ["P2"]}, {"opens_doors": True}):
        reply = home.call("who_set", PHONE, {"device_id": KID_PHONE, "for_way": "kids", **change})
        assert reply.status == 409 and reply.body["error"] == "changed"
    row = home.row(KID_PHONE)
    assert row["way"] == "guest" and row["pages"] is None and row["opens_doors"] is False
    assert home.call("who_set", PHONE, {"device_id": KID_PHONE, "for_way": "guest", "pages": ["P2"]}).status == 200
    home.set(way="kids")
    assert home.row(KID_PHONE)["pages"] is None


# ── who may set it ────────────────────────────────────────────────────


def test_only_an_administrator_sets_it(home) -> None:
    body = {"device_id": WATCH, "way": "kids"}
    assert home.call("who_set", PHONE, body, KID).body["error"] == "not_permitted"
    assert home.call("who_pin_set", PHONE, {"pin": "1234"}, KID).status == 409
    seen = home.call("who_get", KID_PHONE, user=KID).body
    assert seen["may_set"] is False and [row["id"] for row in seen["devices"]] == [KID_PHONE]
    assert home.call("who_set", PHONE, body).body["devices"][2]["way"] == "kids"


def test_a_kids_device_never_sets_it_though_the_account_is_an_administrator_s(home) -> None:
    home.pin("1234")
    home.set(way="kids")
    for _ in range(2):
        assert home.call("who_set", KID_PHONE, {"device_id": KID_PHONE, "way": "everyone"}).body["error"] == "not_permitted"
        assert home.call("who_pin_set", KID_PHONE, {"pin": None}).body["error"] == "not_permitted"
        assert home.call("who_get", KID_PHONE).body["may_set"] is False
        # Nor while the PIN has it open.
        assert home.call("who_unlock", KID_PHONE, {"pin": "1234"}).body == {"ok": True, "open_for": 120}


@pytest.mark.parametrize("body", [
    {}, {"device_id": "gone", "way": "kids"}, {"device_id": PAD, "way": "kids"}, {"device_id": DROID, "way": "kids"}, {"device_id": WATCH, "way": "pet"},
    {"device_id": WATCH, "way": "kids", "pages": "P1"}, {"device_id": WATCH, "way": "kids", "pages": [1]}, {"device_id": WATCH, "way": "kids", "opens_doors": 1},
    {"device_id": WATCH, "pages": ["P1"]}, {"device_id": ["x"]},
])
def test_odd_input_is_refused_and_changes_nothing(home, body) -> None:
    assert home.call("who_set", PHONE, body).status in (400, 404)
    assert home.row(WATCH)["way"] == "everyone"


# ── the PIN ───────────────────────────────────────────────────────────


@pytest.mark.parametrize("pin", ["123", "1234567", "12a4", "", 1234, "١٢٣٤", " 1234"])
def test_a_pin_is_four_to_six_digits(home, pin) -> None:
    assert home.call("who_pin_set", PHONE, {"pin": pin}).status == 400
    assert home.call("who_pin_set", PHONE, {}).status == 400
    assert not home.book.has_pin


def test_the_pin_is_kept_as_a_hash_and_never_sent(home) -> None:
    reply = home.call("who_pin_set", PHONE, {"pin": "4826"}).body
    assert reply["pin"] is True and "4826" not in json.dumps(reply) + json.dumps(FakeStore.files)
    assert home.book.wire(KID_PHONE)["digits"] == 4
    assert home.load().has_pin
    assert home.call("who_pin_set", PHONE, {"pin": None}).body["pin"] is False


def test_the_pin_opens_for_two_minutes_after_the_last_touch(home) -> None:
    home.pin("1234")
    home.set(way="kids")
    assert home.call("who_unlock", KID_PHONE, {"pin": "1234"}).body["open_for"] == 120
    assert not home.book.stops(KID_PHONE, "service", UNLOCK)
    home.clock += 100
    assert home.call("who_unlock", KID_PHONE, {"stay": True}).body["open_for"] == 120
    home.clock += 100
    assert not home.book.stops(KID_PHONE, "page_edit", {})
    home.clock += 121
    assert home.book.stops(KID_PHONE, "service", UNLOCK)
    # Nobody keeps open what is shut.
    assert home.call("who_unlock", KID_PHONE, {"stay": True}).body["open_for"] == 0
    assert home.book.stops(KID_PHONE, "service", UNLOCK)


def test_it_shuts_at_once_when_asked_and_when_the_way_changes(home) -> None:
    home.pin("1234")
    home.set(way="kids")
    for shut in (lambda: home.call("who_unlock", KID_PHONE, {"stay": False}), lambda: home.set(way="guest"), lambda: home.pin("99999"), home.load):
        home.pin("1234")
        home.call("who_unlock", KID_PHONE, {"pin": "1234"})
        assert home.book.is_open(KID_PHONE)
        shut()
        assert not home.book.is_open(KID_PHONE)


def test_wrong_pins_wait_as_on_the_ipad(home) -> None:
    home.pin("1234")
    home.set(way="kids")
    left = [home.call("who_unlock", KID_PHONE, {"pin": "0000"}).body for _ in range(5)]
    assert [one["error"] for one in left] == ["wrong_pin"] * 5
    assert [one["tries"] for one in left] == [4, 3, 2, 1, 0] and left[-1]["seconds"] == 30
    # Also with the right one, and after a restart.
    home.load()
    waits = home.call("who_unlock", KID_PHONE, {"pin": "1234"})
    assert waits.status == 409 and waits.body["error"] == "wait" and waits.body["seconds"] == 30
    # Another device tries for itself.
    assert home.call("who_unlock", WATCH, {"pin": "1234"}).body["ok"] is True
    home.now += 30
    assert home.call("who_unlock", KID_PHONE, {"pin": "0000"}).body["seconds"] == 60
    # A clock that goes back ends no wait.
    home.now -= 5_000
    assert home.call("who_unlock", KID_PHONE, {"pin": "1234"}).body["error"] == "wait"
    home.now += 5_060
    assert home.call("who_unlock", KID_PHONE, {"pin": "1234"}).body["ok"] is True
    assert home.call("who_unlock", KID_PHONE, {"pin": "0000"}).body["tries"] == 4


def test_many_tries_at_once_get_no_more_than_five(home) -> None:
    home.pin("1234")
    home.set(way="kids")

    async def rush():
        return await asyncio.gather(*(home.book.async_unlock(KID_PHONE, f"{n:04}") for n in range(20)), return_exceptions=True)

    assert [err.code for err in asyncio.run(rush())] == ["wrong_pin"] * 5 + ["wait"] * 15


def test_a_new_pin_in_the_panel_ends_the_wait(home) -> None:
    home.pin("1234")
    home.set(way="kids")
    for _ in range(6):
        home.call("who_unlock", KID_PHONE, {"pin": "0000"})
    home.pin("4321")
    assert home.call("who_unlock", KID_PHONE, {"pin": "4321"}).body["ok"] is True


def test_without_a_pin_it_says_ask_a_parent(home) -> None:
    home.set(way="kids")
    reply = home.call("who_unlock", KID_PHONE, {"pin": "1234"})
    assert reply.body["error"] == "no_pin" and "parent" in reply.body["message"]
    assert home.book.wire(KID_PHONE)["digits"] == 0


# ── what is refused ───────────────────────────────────────────────────


def test_everyone_is_never_stopped(home) -> None:
    assert not any(home.book.stops(KID_PHONE, op, {}) for op in ("service", "page_edit", "watch_config_put", "an_op_of_next_year"))


def test_doors_changes_and_what_goes_on(home) -> None:
    home.set(way="kids")
    stops = lambda op, body=None: home.book.stops(KID_PHONE, op, body or {})  # noqa: E731
    assert stops("service", UNLOCK) and not stops("service", LIGHT)
    assert stops("page_edit") and stops("http_action_run") and stops("an_op_of_next_year")
    for op in ("state", "chore_done", "complications_sync", "watch_config_get", "rekey", "live_token_put", "who_get", "who_unlock", "update_metadata"):
        assert not stops(op), op
    home.set(opens_doors=True)
    assert not stops("service", UNLOCK) and not stops("http_action_run")
    assert stops("page_edit") and stops("an_op_of_next_year")


def test_what_its_tiles_ask_about(home, monkeypatch) -> None:
    monkeypatch.setattr(type(home.book), "_gate", lambda _self, _device: home.who.who_gate.Gate(lambda _: False, lambda: {"switch.heater": True}))
    assert not home.book.asks_first(KID_PHONE)("switch.heater")
    home.set(way="kids")
    assert home.book.asks_first(KID_PHONE)("switch.heater") and not home.book.asks_first(KID_PHONE)("switch.fan")
    home.set(opens_doors=True)
    assert not home.book.asks_first(KID_PHONE)("switch.heater")


def test_what_cannot_be_read_stays_shut(home, monkeypatch) -> None:
    home.set(way="kids")

    def broken(_self, _device):
        raise RuntimeError("no registry")

    monkeypatch.setattr(type(home.book), "_gate", broken)
    assert home.book.stops(KID_PHONE, "service", LIGHT)


def test_settings_it_saves(home) -> None:
    home.set(KID_PHONE, "kids")
    home.set(WATCH, "kids")
    put = lambda device, kind, **more: home.book.stops(device, "watch_config_put", {"kind": kind, **more})  # noqa: E731
    assert put(KID_PHONE, "pages")
    # The first record of a kind is the app's own.
    assert not put(KID_PHONE, "menus") and not put(WATCH, "pages")
    home.pages.held |= {(WATCH, "behavior"), (WATCH, "pages"), (KID_PHONE, "behavior")}
    # How a watch connects is what its Settings still show.
    assert not put(WATCH, "behavior") and put(KID_PHONE, "behavior") and put(WATCH, "pages")
    # Never another device's.
    assert put(KID_PHONE, "menus", owner_watch_id=WATCH) and not put(KID_PHONE, "menus", owner_watch_id=KID_PHONE)
    # Nor does it count as somebody at the device.
    home.pin("1234")
    home.call("who_unlock", KID_PHONE, {"pin": "1234"})
    home.clock += 100
    assert not put(KID_PHONE, "pages")
    home.clock += 100
    assert put(KID_PHONE, "pages")


def test_it_pairs_a_child_s_watch_again_but_no_new_one_and_no_parent_s(home) -> None:
    home.set(way="kids")
    codes = {"OLD": types.SimpleNamespace(watch_id=WATCH), "NEW": types.SimpleNamespace(watch_id="watch-2")}
    home.data.pair_request_store = types.SimpleNamespace(get=codes.get)
    assert home.book.stops(KID_PHONE, "pair_confirm", {"code": "OLD"}) and home.book.stops(KID_PHONE, "pair_confirm", {"code": "NEW"})
    home.set(WATCH, "guest")
    assert not home.book.stops(KID_PHONE, "pair_confirm", {"code": "OLD"})
    # An unknown code is answered as ever.
    assert not home.book.stops(KID_PHONE, "pair_confirm", {"code": "X"}) and not home.book.stops(KID_PHONE, "pair_confirm", {})


# ── what the device hears ─────────────────────────────────────────────


def test_what_rides_the_poll(home) -> None:
    before = home.book.wire(KID_PHONE)
    assert before == {"way": "everyone", "pages": None, "opens_doors": True, "digits": 0, "hash": before["hash"]}
    assert home.book.wire(PAD) is None and home.book.wire(DROID) is None and home.book.wire("gone") is None
    told = []
    stop = home.book.async_add_listener(lambda: told.append(home.book.wire(KID_PHONE)["hash"]))
    home.set(way="kids", pages=["P1"])
    home.pin("123456")
    stop()
    home.set(way="guest")
    assert len({before["hash"], *told}) == 3
    assert {k: v for k, v in home.book.wire(KID_PHONE).items() if k != "hash"} == {"way": "guest", "pages": ["P0", "P3"], "opens_doors": False, "digits": 6}


def test_it_holds_after_a_restart_and_a_new_pairing_and_not_after_a_removal(home) -> None:
    home.set(way="kids", pages=["P1"])
    asyncio.run(home.book.async_note_knows(KID_PHONE))
    held = home.book.wire(KID_PHONE)
    home.load()
    assert home.book.wire(KID_PHONE) == held and home.row(KID_PHONE)["knows"] is True
    # Paired again under its id, by another person too.
    home.secrets[KID_PHONE] = types.SimpleNamespace(**{**vars(home.secrets[KID_PHONE]), "user_id": KID})
    assert home.book.way(KID_PHONE) == "kids"
    asyncio.run(home.book.drop_device(KID_PHONE))
    assert home.book.wire(KID_PHONE)["way"] == "everyone" and home.load().way(KID_PHONE) == "everyone"


@pytest.mark.parametrize("says", [{"form": "ipad"}, {"platform": "android"}])
def test_a_device_does_not_free_itself_by_what_it_says_it_is(home, says) -> None:
    home.set(way="kids")
    vars(home.secrets[KID_PHONE]).update(says)
    assert home.book.stops(KID_PHONE, "service", UNLOCK) and home.book.wire(KID_PHONE)["way"] == "kids"
    assert home.call("who_set", KID_PHONE, {"device_id": KID_PHONE, "way": "everyone"}).body["error"] == "not_permitted"
    # A parent still sees it and sets it free. Then it is an iPad, with a lock of its own.
    assert home.row(KID_PHONE)["way"] == "kids"
    home.set(way="everyone")
    assert home.book.wire(KID_PHONE) is None and KID_PHONE not in [row["id"] for row in home.call("who_get", PHONE).body["devices"]]


def test_junk_on_disk_is_left_out(home) -> None:
    FakeStore.files = {"wrist_assistant.who": {"pin": {"salt": "x"}, "devices": {PHONE: "kids", WATCH: {"way": "pet", "rules": {}}, KID_PHONE: {"way": "kids", "rules": {"kids": {"pages": 4}}}}}}
    book = home.load()
    assert not book.has_pin and book.way(WATCH) == "everyone"
    assert book.way(KID_PHONE) == "kids" and book.wire(KID_PHONE)["pages"] is None


# ── the panel ─────────────────────────────────────────────────────────


def test_the_panel_sets_it_too(home) -> None:
    sent, refused = [], []
    connection = types.SimpleNamespace(send_result=lambda _id, result: sent.append(result), send_error=lambda _id, code, _message: refused.append(code))
    home.hass.data["wrist_assistant"] = home.data
    asyncio.run(home.who.ws_who_get(home.hass, connection, {"id": 1}))
    asyncio.run(home.who.ws_who_set(home.hass, connection, {"id": 2, "device_id": WATCH, "way": "kids", "pages": ["P0"]}))
    asyncio.run(home.who.ws_who_pin_set(home.hass, connection, {"id": 3, "pin": "1234"}))
    asyncio.run(home.who.ws_who_set(home.hass, connection, {"id": 4, "device_id": "gone", "way": "kids"}))
    assert [row["is_me"] for row in sent[0]["devices"]] == [False] * 3
    assert {row["id"]: row["way"] for row in sent[1]["devices"]}[WATCH] == "kids" and sent[2]["pin"] is True
    assert refused == ["not_found"]
