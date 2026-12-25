"""The user a widget secret is bound to, with no Home Assistant.

A secret registered through ``/v2/register_secret`` is bound to the Home
Assistant user behind the bearer, and every HMAC request signed with it runs
as that user. These tests load the real ``WidgetSecretStore`` under stubbed
Home Assistant modules, and pull ``WARegisterSecretView`` out of
``wa_v2_views.py`` by name the way ``test_v2_views_inprocess.py`` does, to pin
the rules:

* a fresh registration records the registering user;
* an entry that predates binding takes the first user it is re-provisioned
  by, silently, as an idempotent refresh (the automatic re-provision after an
  upgrade binds every existing device without anyone re-pairing);
* the same user may rekey their own device, and an admin may rekey anyone's;
* a different non-admin user is refused with 403 and the entry is untouched;
* no device is ever bound to a user through the iPhone it names: a bearer
  registration binds to the bearer's user only, and the signed metadata
  refresh ignores ``owner_iphone_id`` altogether;
* the stored user survives a save/load round trip;
* the ``/live`` snapshot cap spends down and then stops.
"""

from __future__ import annotations

import __future__
import ast
import asyncio
import base64
import contextlib
import hmac
import importlib.util
import inspect
import logging
import sys
import types
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pytest
from capped_body_stubs import CAPPED_BODY_NAMES

from device_lookup_loader import show_reported_device
from platform_names import platform_namespace
from test_pair_requests import loaded_pair_module

_PKG = "custom_components.wrist_assistant"
_SRC = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"

SECRET_A = base64.b64encode(b"a" * 32).decode()
SECRET_B = base64.b64encode(b"b" * 32).decode()


# ── stubs ────────────────────────────────────────────────────────────────


class _FakeStore:
    def __init__(self, *_args: object, **kwargs: object) -> None:
        self.saved: dict | None = None
        self.kwargs = kwargs
        # Every payload written at once (`async_save`), not debounced, in
        # order, so a test can tell an immediate write from a delayed one.
        self.saved_now: list[dict] = []

    async def async_load(self) -> dict | None:
        return self.saved

    def async_delay_save(self, serialize, *_args: object, **_kwargs: object) -> None:
        self.saved = serialize()

    async def async_save(self, data: dict) -> None:
        self.saved = data
        self.saved_now.append(data)


def _stub(name: str, **attrs: object) -> types.ModuleType:
    module = sys.modules.get(name) or types.ModuleType(name)
    for key, value in attrs.items():
        setattr(module, key, value)
    sys.modules[name] = module
    parent, _, leaf = name.rpartition(".")
    if parent and parent in sys.modules:
        setattr(sys.modules[parent], leaf, module)
    return module


def _load(name: str):
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _SRC / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[f"{_PKG}.{name}"] = module
    spec.loader.exec_module(module)
    return module


@contextlib.contextmanager
def _loaded_store():
    saved_modules = dict(sys.modules)
    try:
        _stub("homeassistant")
        _stub("homeassistant.core", HomeAssistant=type("HomeAssistant", (), {}))
        _stub("homeassistant.helpers")
        _stub("homeassistant.helpers.storage", Store=_FakeStore)
        _stub("homeassistant.util")
        _stub(
            "homeassistant.util.dt",
            parse_datetime=lambda value: None,
            utcnow=lambda: datetime.now(UTC),
        )
        pkg = types.ModuleType(_PKG)
        pkg.__path__ = []
        sys.modules[_PKG] = pkg
        _stub(
            f"{_PKG}.const",
            WIDGET_SECRET_STORAGE_KEY="wrist_assistant.widget_secrets",
            WIDGET_SECRET_STORAGE_VERSION=1,
            DOMAIN="wrist_assistant",
        )
        _load("device_lookup")
        yield _load("widget_secret_store")
    finally:
        for key in list(sys.modules):
            if key not in saved_modules:
                del sys.modules[key]
        sys.modules.update(saved_modules)


# ── the register view, out of wa_v2_views.py by name ─────────────────────


class _Response:
    def __init__(
        self, status: int = 200, text: str = "", body: Any = None, content_type: str | None = None
    ) -> None:
        self.status = status
        self.text = text
        self.body = body
        self.content_type = content_type


class _View:
    def json(self, result: Any, status_code: int = 200, headers: Any = None) -> _Response:
        return _Response(status=status_code, body=result)

    def json_message(self, message: str, status_code: int = 200, **_: Any) -> _Response:
        return _Response(status=status_code, body={"message": message})


class _User:
    def __init__(self, user_id: str, *, is_admin: bool = False) -> None:
        self.id = user_id
        self.is_admin = is_admin
        self.is_active = True


class _Request:
    """What the views read: the JSON body, ``hass_user`` and the address."""

    def __init__(self, payload: dict, user: _User | None, *, remote: str | None = None) -> None:
        self._payload = payload
        self._user = user
        self.remote = remote

    async def json(self) -> dict:
        return self._payload

    def get(self, key: str, default: Any = None) -> Any:
        if key == "hass_user":
            return self._user
        return default


def _register_view_class() -> type:
    path = _SRC / "wa_v2_views.py"
    tree = ast.parse(path.read_text(), filename=str(path))
    wanted = [
        node
        for node in tree.body
        if isinstance(node, ast.ClassDef) and node.name == "WARegisterSecretView"
    ]
    assert len(wanted) == 1
    code = compile(
        ast.Module(body=wanted, type_ignores=[]),
        str(path),
        "exec",
        flags=__future__.annotations.compiler_flag,
        dont_inherit=True,
    )
    registry = types.SimpleNamespace(async_get_device=lambda **_: None)
    # The field checks live in wa_pair_requests.py, shared with pair/start.
    with loaded_pair_module() as pair_mod:
        validate_pair_fields = pair_mod.validate_pair_fields
    namespace: dict[str, Any] = {
        **CAPPED_BODY_NAMES,
        "validate_pair_fields": validate_pair_fields,
        "Any": Any,
        "base64": base64,
        "Response": _Response,
        "HomeAssistantView": _View,
        "DOMAIN": "wrist_assistant",
        "hmac": hmac,
        "LIBRARY_OWNER_ID": "library",
        "WA_PROTOCOL_VERSION": 2,
        "DEFAULT_HMAC_ALGO": "hmac-sha256",
        "SUPPORTED_HMAC_ALGOS": frozenset({"hmac-sha256"}),
        "_LOGGER": logging.getLogger("test_widget_secret_user_binding"),
        "log_secret_registered": lambda *a, **k: None,
        "log_secret_reprovisioned": lambda *a, **k: None,
        "dr": types.SimpleNamespace(async_get=lambda _hass: registry),
        "show_reported_device": show_reported_device,
        **platform_namespace(),
    }
    exec(code, namespace)  # noqa: S102
    return namespace["WARegisterSecretView"]


@pytest.fixture
def env():
    with _loaded_store() as store_mod:
        store = store_mod.WidgetSecretStore(object())
        asyncio.run(store.async_load())
        hass = types.SimpleNamespace(
            data={"wrist_assistant": types.SimpleNamespace(widget_secret_store=store)}
        )
        view = _register_view_class()(hass)
        yield types.SimpleNamespace(store=store, store_mod=store_mod, view=view)


def _post(env, payload: dict, user: _User | None) -> _Response:
    body = {"watch_id": "watch-1", "secret_b64": SECRET_A, "label": "test"}
    body.update(payload)
    return asyncio.run(env.view.post(_Request(body, user)))


ALICE = _User("alice")
BOB = _User("bob")
ROOT = _User("root", is_admin=True)


# ── binding ──────────────────────────────────────────────────────────────


def test_a_fresh_registration_records_the_user(env) -> None:
    reply = _post(env, {}, ALICE)
    assert reply.status == 200, reply.body
    assert env.store.get("watch-1").user_id == "alice"


def test_a_legacy_entry_takes_the_first_user_as_an_idempotent_refresh(env) -> None:
    # Paired before binding existed: no user on the entry.
    env.store.register("watch-1", SECRET_A, "test")
    assert env.store.get("watch-1").user_id is None

    result = env.store.register("watch-1", SECRET_A, "test", user_id="alice")
    assert result == "idempotent"
    assert env.store.get("watch-1").user_id == "alice"


def test_the_same_user_can_rekey_their_own_device(env) -> None:
    _post(env, {}, ALICE)
    reply = _post(env, {"secret_b64": SECRET_B}, ALICE)
    assert reply.status == 200, reply.body
    entry = env.store.get("watch-1")
    assert entry.secret_b64 == SECRET_B
    assert entry.user_id == "alice"


def test_a_different_non_admin_is_refused_and_the_entry_is_untouched(env) -> None:
    _post(env, {}, ALICE)
    reply = _post(env, {"secret_b64": SECRET_B}, BOB)
    assert reply.status == 403
    entry = env.store.get("watch-1")
    assert entry.secret_b64 == SECRET_A
    assert entry.user_id == "alice"


def test_an_admin_can_rekey_anyone_and_the_device_moves_to_them(env) -> None:
    _post(env, {}, ALICE)
    reply = _post(env, {"secret_b64": SECRET_B}, ROOT)
    assert reply.status == 200, reply.body
    entry = env.store.get("watch-1")
    assert entry.secret_b64 == SECRET_B
    assert entry.user_id == "root"


def test_a_legacy_entry_can_be_claimed_through_the_view(env) -> None:
    env.store.register("watch-1", SECRET_A, "test")
    reply = _post(env, {}, BOB)
    assert reply.status == 200, reply.body
    assert env.store.get("watch-1").user_id == "bob"


def test_a_non_admin_cannot_put_a_new_key_on_a_legacy_entry(env) -> None:
    """An entry bound to no one belongs to whoever holds its key. A signed-in
    user with a different key would take the device's identity."""
    env.store.register("watch-1", SECRET_A, "test")
    reply = _post(env, {"secret_b64": SECRET_B}, BOB)
    assert reply.status == 403
    entry = env.store.get("watch-1")
    assert entry.secret_b64 == SECRET_A
    assert entry.user_id is None


def test_an_admin_may_put_a_new_key_on_a_legacy_entry(env) -> None:
    env.store.register("watch-1", SECRET_A, "test")
    reply = _post(env, {"secret_b64": SECRET_B}, ROOT)
    assert reply.status == 200, reply.body
    entry = env.store.get("watch-1")
    assert entry.secret_b64 == SECRET_B
    assert entry.user_id == "root"


def test_overlong_fields_are_refused(env) -> None:
    assert _post(env, {"watch_id": "w" * 129}, ALICE).status == 400
    assert _post(env, {"device_name": "n" * 257}, ALICE).status == 400
    assert env.store.get("watch-1") is None


def test_the_reply_says_whether_the_entry_is_bound(env) -> None:
    assert _post(env, {}, ALICE).body["user_bound"] is True
    assert _post(env, {"watch_id": "watch-2"}, None).body["user_bound"] is False


# ── binding a watch through its iPhone ───────────────────────────────────


def test_an_iphone_re_registration_binds_its_unbound_watches(env) -> None:
    # Paired before binding: the iPhone and two watches, none with a user.
    env.store.register("iphone-1", SECRET_A, "iphone-self-provision")
    env.store.register("watch-a", SECRET_B, "watch-self-provision", owner_iphone_id="iphone-1")
    env.store.register("watch-b", SECRET_B, "watch-self-provision", owner_iphone_id="iphone-1")
    env.store.register("watch-other", SECRET_B, "watch-self-provision", owner_iphone_id="iphone-9")

    reply = _post(env, {"watch_id": "iphone-1", "label": "iphone-self-provision"}, ALICE)
    assert reply.status == 200, reply.body
    assert env.store.get("watch-a").user_id == "alice"
    assert env.store.get("watch-b").user_id == "alice"
    assert env.store.get("watch-other").user_id is None


def test_a_bound_watch_is_not_rebound_through_its_iphone(env) -> None:
    env.store.register("iphone-1", SECRET_A, "iphone-self-provision")
    env.store.register(
        "watch-a", SECRET_B, "watch-self-provision", owner_iphone_id="iphone-1", user_id="bob"
    )
    _post(env, {"watch_id": "iphone-1", "label": "iphone-self-provision"}, ALICE)
    assert env.store.get("watch-a").user_id == "bob"


def test_a_registration_without_a_user_never_takes_the_named_iphone_s_user(env) -> None:
    """The owner id is only the registering client's word, so naming a bound
    iPhone is no way to run as that iPhone's user."""
    _post(env, {"watch_id": "iphone-1", "label": "iphone-self-provision"}, ROOT)
    reply = _post(
        env,
        {"watch_id": "watch-a", "label": "watch-self-provision", "owner_iphone_id": "iphone-1"},
        None,
    )
    assert reply.status == 200, reply.body
    assert env.store.get("watch-a").user_id is None
    assert reply.body["user_bound"] is False


def test_a_registration_naming_another_person_s_iphone_is_bound_to_the_bearer(env) -> None:
    _post(env, {"watch_id": "iphone-1", "label": "iphone-self-provision"}, ROOT)
    reply = _post(
        env,
        {"watch_id": "watch-a", "label": "watch-self-provision", "owner_iphone_id": "iphone-1"},
        BOB,
    )
    assert reply.status == 200, reply.body
    assert env.store.get("watch-a").user_id == "bob"
    assert env.store.get("iphone-1").user_id == "root"


def test_there_is_no_way_to_bind_a_device_through_the_iphone_it_names(env) -> None:
    assert not hasattr(env.store, "inherit_owner_user")
    source = (_SRC / "wa_v2_views.py").read_text() + (_SRC / "pairing_ws.py").read_text()
    assert "inherit_owner_user" not in source


# ── the signed metadata refresh ──────────────────────────────────────────


class _MetadataCtx:
    def __init__(self, env, watch_id: str, payload: dict) -> None:
        self.hass = object()
        self.domain_data = types.SimpleNamespace(widget_secret_store=env.store)
        self.watch_id = watch_id
        self.payload = payload

    def signed_json(self, body: dict, status: int = 200) -> _Response:
        return _Response(status=status, body=body)


def _update_metadata(env, watch_id: str, payload: dict) -> _Response:
    path = _SRC / "wa_v2_views.py"
    tree = ast.parse(path.read_text(), filename=str(path))
    wanted = [
        node
        for node in tree.body
        if isinstance(node, ast.AsyncFunctionDef) and node.name == "_op_update_metadata"
    ]
    assert len(wanted) == 1
    code = compile(
        ast.Module(body=wanted, type_ignores=[]),
        str(path),
        "exec",
        flags=__future__.annotations.compiler_flag,
        dont_inherit=True,
    )
    registry = types.SimpleNamespace(async_get_device=lambda **_: None)
    with loaded_pair_module() as pair_mod:
        text_max = pair_mod.REGISTER_TEXT_MAX_LEN
    namespace: dict[str, Any] = {
        **CAPPED_BODY_NAMES,
        "Response": _Response,
        "_OpContext": object,
        "DOMAIN": "wrist_assistant",
        "REGISTER_TEXT_MAX_LEN": text_max,
        "dr": types.SimpleNamespace(async_get=lambda _hass: registry),
        "show_reported_device": show_reported_device,
        **platform_namespace(),
    }
    exec(code, namespace)  # noqa: S102
    return asyncio.run(namespace["_op_update_metadata"](_MetadataCtx(env, watch_id, payload)))


class _Disk:
    """A ``Store`` that counts what was written at once and what later."""

    def __init__(self, fail: bool = False) -> None:
        self.saved = 0
        self.delayed = 0
        self.fail = fail

    def async_delay_save(self, *_a: object, **_k: object) -> None:
        self.delayed += 1

    async def async_save(self, _data: Any) -> None:
        if self.fail:
            raise OSError("disk full")
        self.saved += 1


def test_a_new_version_is_on_disk_before_the_reply_and_a_repeat_keeps_the_debounce(env) -> None:
    env.store.register("phone-1", SECRET_A, "iphone-self-provision", user_id="root", app_version="3.0.1")
    env.store._store = disk = _Disk()

    assert _update_metadata(env, "phone-1", {"app_version": "3.2.0"}).status == 200
    assert disk.saved == 1
    # A launch that reports the same version, and one that reports none.
    assert _update_metadata(env, "phone-1", {"app_version": "3.2.0"}).status == 200
    assert _update_metadata(env, "phone-1", {"device_name": "Kitchen"}).status == 200
    assert disk.saved == 1
    assert disk.delayed > 0


def test_a_failed_version_write_changes_no_reply_and_is_tried_again(env) -> None:
    env.store.register("phone-1", SECRET_A, "iphone-self-provision", user_id="root", app_version="3.0.1")
    env.store._store = disk = _Disk(fail=True)

    reply = _update_metadata(env, "phone-1", {"app_version": "3.2.0"})
    assert reply.status == 200
    assert reply.body["app_version"] == "3.2.0"
    assert disk.delayed > 0


def test_an_unbound_device_cannot_name_an_admin_s_iphone_and_run_as_the_admin(env) -> None:
    """The attack: a legacy device bound to no one names an admin's iPhone
    (its id is in the device registry) and would then be bound to the admin."""
    env.store.register("iphone-admin", SECRET_A, "iphone-self-provision", user_id="root")
    env.store.register("legacy-watch", SECRET_B, "watch-self-provision")

    reply = _update_metadata(
        env, "legacy-watch", {"owner_iphone_id": "iphone-admin", "app_version": "9.9"}
    )
    assert reply.status == 200, reply.body
    entry = env.store.get("legacy-watch")
    assert entry.user_id is None
    assert entry.owner_iphone_id is None
    assert entry.app_version == "9.9"
    assert reply.body["user_bound"] is False
    assert reply.body["owner_iphone_id"] is None

    # And the admin's iPhone pairing again does not collect it either.
    assert env.store.bind_owned_watches("iphone-admin", "root") == []
    assert env.store.get("legacy-watch").user_id is None


@pytest.mark.parametrize(
    ("value", "expected"), [(True, True), (False, False), ("yes", None), (1, None), (None, None)]
)
def test_only_a_boolean_says_the_standard_settings(env, value, expected) -> None:
    env.store.register("watch-a", SECRET_B, "watch-self-provision", user_id="alice")
    reply = _update_metadata(env, "watch-a", {"standard_settings": value})
    assert reply.status == 200, reply.body
    assert env.store.get("watch-a").standard_settings is expected


def test_the_metadata_refresh_keeps_the_stored_owner(env) -> None:
    env.store.register(
        "watch-a", SECRET_B, "watch-self-provision", owner_iphone_id="iphone-1", user_id="alice"
    )
    reply = _update_metadata(env, "watch-a", {"owner_iphone_id": "iphone-9"})
    assert reply.status == 200, reply.body
    assert env.store.get("watch-a").owner_iphone_id == "iphone-1"
    assert reply.body["owner_iphone_id"] == "iphone-1"
    assert env.store.get("watch-a").user_id == "alice"


def test_the_store_s_metadata_update_takes_no_owner() -> None:
    with _loaded_store() as store_mod:
        params = inspect.signature(store_mod.WidgetSecretStore.update_metadata).parameters
    assert "owner_iphone_id" not in params


@pytest.mark.parametrize("field", ["app_version", "app_build", "device_name", "screen_size"])
def test_the_metadata_refresh_refuses_a_field_longer_than_pairing_allows(env, field) -> None:
    """Pairing caps these fields; the signed refresh must not get round it."""
    env.store.register(
        "watch-a",
        SECRET_B,
        "watch-self-provision",
        app_version="1.0",
        app_build="1",
        device_name="Watch",
        screen_size="208x248",
        user_id="alice",
    )
    before = env.store.get("watch-a")
    kept = getattr(before, field)

    reply = _update_metadata(env, "watch-a", {field: "x" * 257})
    assert reply.status == 400
    assert reply.text == f"{field} too long"
    assert getattr(env.store.get("watch-a"), field) == kept

    # Exactly at the cap is still taken, the same edge pairing allows.
    reply = _update_metadata(env, "watch-a", {field: "y" * 256})
    assert reply.status == 200, reply.body
    assert getattr(env.store.get("watch-a"), field) == "y" * 256


def test_the_store_keeps_the_old_value_when_handed_an_over_long_one(env) -> None:
    """The store's own cap, for any caller that skips the op's check."""
    env.store.register("watch-a", SECRET_B, "watch-self-provision", device_name="Watch")
    assert env.store.update_metadata("watch-a", device_name="n" * 257, app_version="2.0")
    entry = env.store.get("watch-a")
    assert entry.device_name == "Watch"
    assert entry.app_version == "2.0"


def test_the_store_cap_matches_the_pairing_cap(env) -> None:
    with loaded_pair_module() as pair_mod:
        assert env.store_mod.METADATA_TEXT_MAX_LEN == pair_mod.REGISTER_TEXT_MAX_LEN


# ── persistence ──────────────────────────────────────────────────────────


def test_the_user_survives_a_save_and_load(env) -> None:
    env.store.register("watch-1", SECRET_A, "test", user_id="alice")
    env.store.register("watch-old", SECRET_B, "test")
    saved = env.store._store.saved
    assert saved["secrets"]["watch-1"]["user_id"] == "alice"
    assert saved["secrets"]["watch-old"]["user_id"] is None

    reloaded = env.store_mod.WidgetSecretStore(object())
    reloaded._store.saved = saved
    asyncio.run(reloaded.async_load())
    assert reloaded.get("watch-1").user_id == "alice"
    assert reloaded.get("watch-old").user_id is None


# ── the main house ───────────────────────────────────────────────────────


def test_main_house_is_on_disk_only_while_false(env) -> None:
    """A watch that never said otherwise keeps the file it always had."""
    env.store.register("watch-1", SECRET_A, "test")
    env.store.register("watch-2", SECRET_B, "test")
    assert env.store.get("watch-1").main_house is True
    assert "main_house" not in env.store._store.saved["secrets"]["watch-1"]

    assert env.store.note_main_house("watch-1", False) is True
    assert env.store.note_main_house("watch-1", False) is False
    saved = env.store._store.saved
    assert saved["secrets"]["watch-1"]["main_house"] is False
    assert "main_house" not in saved["secrets"]["watch-2"]

    reloaded = env.store_mod.WidgetSecretStore(object())
    reloaded._store.saved = saved
    asyncio.run(reloaded.async_load())
    assert reloaded.get("watch-1").main_house is False
    assert reloaded.get("watch-2").main_house is True

    assert env.store.note_main_house("watch-1", True) is True
    assert "main_house" not in env.store._store.saved["secrets"]["watch-1"]
    assert env.store.note_main_house("nope", False) is False


def test_a_re_key_is_written_at_once_and_keeps_the_rest(env) -> None:
    """The re-key op signs its reply with the new key, so the store writes
    the file before it hands control back, not on the debounce."""
    env.store.register("phone-1", SECRET_A, "iphone-self-provision", user_id="alice")
    assert env.store._store.saved_now == []
    assert asyncio.run(env.store.async_replace_secret("phone-1", SECRET_B)) is True
    [written] = env.store._store.saved_now
    assert written["secrets"]["phone-1"]["secret_b64"] == SECRET_B
    assert written["secrets"]["phone-1"]["user_id"] == "alice"
    assert env.store.get("phone-1").secret_b64 == SECRET_B
    # A device that went in a race writes nothing.
    assert asyncio.run(env.store.async_replace_secret("gone", SECRET_B)) is False
    assert len(env.store._store.saved_now) == 1


@pytest.mark.parametrize(
    ("label", "is_watch"),
    [
        ("watch-code-pair", True),
        ("watch-self-provision", True),
        (None, True),
        ("iphone-self-provision", False),
    ],
)
def test_only_a_watch_entry_counts_as_a_paired_watch(env, label, is_watch) -> None:
    """The watch config store asks this before the panel makes a watch's
    first record, so an iPhone id must never pass."""
    env.store.register("device-1", SECRET_A, label)
    assert env.store.is_paired_watch("device-1") is is_watch
    assert env.store.is_paired_watch("unknown") is False


def test_a_new_pair_keeps_the_main_house_mark(env) -> None:
    """Pairing again rekeys the entry; where the settings come from is not
    secret material, and the next get says it again anyway."""
    env.store.register("watch-1", SECRET_A, "test")
    env.store.note_main_house("watch-1", False)
    assert env.store.register("watch-1", SECRET_B, "test") == "rekey"
    assert env.store.get("watch-1").main_house is False


# ── an iPhone app that shows its own pages ───────────────────────────────


def test_phone_pages_is_on_disk_only_while_true(env) -> None:
    """A phone is marked once and for good; the file of a phone that never
    polled is the one it always was."""
    env.store.register("phone-1", SECRET_A, "iphone-self-provision")
    env.store.register("phone-2", SECRET_B, "iphone-self-provision")
    assert env.store.get("phone-1").phone_pages is False
    assert "phone_pages" not in env.store._store.saved["secrets"]["phone-1"]

    assert env.store.note_phone_pages("phone-1") is True
    assert env.store.note_phone_pages("phone-1") is False
    saved = env.store._store.saved
    assert saved["secrets"]["phone-1"]["phone_pages"] is True
    assert "phone_pages" not in saved["secrets"]["phone-2"]

    reloaded = env.store_mod.WidgetSecretStore(object())
    reloaded._store.saved = saved
    asyncio.run(reloaded.async_load())
    assert reloaded.get("phone-1").phone_pages is True
    assert reloaded.get("phone-2").phone_pages is False


def test_only_an_iphone_is_marked_for_phone_pages(env) -> None:
    env.store.register("watch-1", SECRET_A, "watch-self-provision")
    assert env.store.note_phone_pages("watch-1") is False
    assert env.store.get("watch-1").phone_pages is False
    assert env.store.note_phone_pages("nope") is False


def test_a_new_pair_keeps_the_phone_pages_mark(env) -> None:
    env.store.register("phone-1", SECRET_A, "iphone-self-provision")
    env.store.note_phone_pages("phone-1")
    assert env.store.register("phone-1", SECRET_B, "iphone-self-provision") == "rekey"
    assert env.store.get("phone-1").phone_pages is True


# ── the live snapshot cap ────────────────────────────────────────────────


def test_live_recaptures_spend_down_and_then_stop() -> None:
    path = _SRC / "notification_snapshot.py"
    spec = importlib.util.spec_from_file_location("wa_ns_under_binding_test", path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    try:
        spec.loader.exec_module(module)
        store = module.NotificationSnapshotStore()
        token = store.put(b"JPEG", entity_id="camera.front", now=1_000.0)
        allowed = [store.consume_live(token, now=1_001.0) for _ in range(module.DEFAULT_LIVE_CAPTURE_LIMIT + 2)]
        assert allowed == [True] * module.DEFAULT_LIVE_CAPTURE_LIMIT + [False, False]
        # The frozen frame is still served after the cap.
        assert store.get(token, now=1_002.0).data == b"JPEG"
        # An unknown token never captures.
        assert store.consume_live("nope", now=1_002.0) is False
    finally:
        sys.modules.pop(spec.name, None)


def test_the_secret_file_is_a_private_store(env) -> None:
    """Every device's key is in it, so Home Assistant writes it readable by
    its own account only, like the client certificates."""
    assert env.store._store.kwargs.get("private") is True
