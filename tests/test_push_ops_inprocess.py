"""In-process tests for the step 6 push ops and push token readers.

The same approach as ``test_watch_config_ops_inprocess.py``: the handlers are
pulled out of ``wa_v2_views.py`` by name and run in a namespace of stand-ins,
against a real ``NotificationTokenStore``. They cover both caller shapes the
integration now meets:

* the new app (``push_paired_by_user``): an iPhone that names no watch. Its
  ``ios`` token files under itself, its status reply counts its user's
  watches, and its test push routes as a real alert.
* an older app: an iPhone naming ``companion_watch_id``. Its token still
  files under the phone, the companion is still checked (403 for a watch it
  does not own), and the replies speak about that watch with "ios" in the
  platforms, so its rows stay green.

The binary sensors' readers sit at the bottom, built without Home Assistant.
"""

from __future__ import annotations

import __future__
import ast
import asyncio
import importlib.util
import logging
import sys
import types
from pathlib import Path
from typing import Any

import pytest

from device_lookup_loader import paired_device_name
from test_notification_tokens import _loaded_notifications

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_MODULE = _PKG_DIR / "wa_v2_views.py"
_LAZY_PKG = "wa_push_ops_test_pkg"

_NAMES = (
    "_resolve_companion_target",
    "_caller_is_iphone",
    "_push_status_fields",
    "_op_notifications_register",
    "_op_notifications_status",
    "_op_send_test_notification",
    "_op_pro_open_on_phone",
    "_op_watch_secret_status",
)


class _Response:
    def __init__(self, status: int = 200, body: Any = None, text: str | None = None) -> None:
        self.status = status
        self.body = body
        self.text = text


class _HomeAssistantError(Exception):
    pass


class _Secrets:
    def __init__(self, entries: dict[str, Any]) -> None:
        self.entries = entries

    def get(self, device_id: str) -> Any:
        return self.entries.get(device_id)

    @property
    def all_entries(self) -> dict[str, Any]:
        return dict(self.entries)


def _phone(user_id: str | None = "u1") -> Any:
    return types.SimpleNamespace(device_kind="iphone", user_id=user_id, owner_iphone_id=None)


def _watch(user_id: str | None = "u1", owner: str | None = None) -> Any:
    return types.SimpleNamespace(device_kind="watch", user_id=user_id, owner_iphone_id=owner)


class _Hass:
    def __init__(self) -> None:
        self.tasks: list[Any] = []

    def async_create_task(self, coro, name: str | None = None) -> None:
        coro.close()
        self.tasks.append(name)


class _Env:
    def __init__(self, notif: Any, entries: dict[str, Any]) -> None:
        self.notif = notif
        self.tokens = notif.NotificationTokenStore(object())
        self.secrets = _Secrets(entries)
        self.hass = _Hass()
        self.prebound: list[tuple[str, str]] = []
        self.delivered: list[list[str]] = []
        # Each push's extra data and the (store id, platform) of every route.
        self.pushes: list[dict[str, Any]] = []
        self.domain_data = types.SimpleNamespace(
            notification_store=self.tokens, widget_secret_store=self.secrets
        )
        self.views = self._handlers()

    def _handlers(self) -> dict[str, Any]:
        tree = ast.parse(_MODULE.read_text(), filename=str(_MODULE))
        wanted = [
            node
            for node in tree.body
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name in _NAMES
        ]
        assert sorted(n.name for n in wanted) == sorted(_NAMES)
        code = compile(
            ast.Module(body=wanted, type_ignores=[]),
            str(_MODULE),
            "exec",
            flags=__future__.annotations.compiler_flag,
            dont_inherit=True,
        )
        env = self

        async def _deliver_push(hass, data, *, target_watch_ids=None, **_kwargs):
            env.delivered.append(list(target_watch_ids or []))
            routes = env.notif.resolve_push_routes(
                env.secrets.all_entries,
                env.tokens.all_entries,
                env.tokens.delivery_modes(),
                target_watch_ids,
            )
            env.pushes.append({
                "extra": _kwargs.get("extra_data"),
                "routes": [(route.store_id, route.entry.platform) for route in routes],
            })
            return {"sent": len(routes), "failed": 0, "failures": {}}

        # The test op imports _deliver_push lazily from its package.
        lazy = types.ModuleType(_LAZY_PKG)
        lazy.__path__ = []
        lazy._deliver_push = _deliver_push
        sys.modules[_LAZY_PKG] = lazy

        namespace: dict[str, Any] = {
            "__name__": f"{_LAZY_PKG}.wa_v2_views",
            "__package__": _LAZY_PKG,
            "Any": Any,
            "Response": _Response,
            "HomeAssistantError": _HomeAssistantError,
            "_LOGGER": logging.getLogger("test_push_ops"),
            "PLATFORM_IOS": self.notif.PLATFORM_IOS,
            "DELIVERY_MODE_MIRROR": self.notif.DELIVERY_MODE_MIRROR,
            "is_iphone_entry": self.notif.is_iphone_entry,
            "is_ipad_entry": self.notif.is_ipad_entry,
            "phone_watch_ids": self.notif.phone_watch_ids,
            "phone_family_watch_ids": self.notif.phone_family_watch_ids,
            "watch_phone_ids": self.notif.watch_phone_ids,
            "_OPEN_PRO_PUSH_KEY": "wa_open_pro",
            "resolve_push_routes": self.notif.resolve_push_routes,
            "log_push_token_registered": lambda *a, **k: None,
            "_prebind_relay_token": lambda hass, data, wid, platform: env.prebound.append(
                (wid, platform)
            ),
        }
        exec(code, namespace)  # noqa: S102
        return namespace

    def call(self, op: str, signer: str, payload: dict) -> _Response:
        secret = self.secrets.get(signer)
        ctx = types.SimpleNamespace(
            hass=self.hass,
            domain_data=self.domain_data,
            payload=payload,
            watch_id=signer,
            user_id=getattr(secret, "user_id", None),
            op=op,
            signed_json=lambda body, status=200: _Response(status=status, body=body),
        )
        return asyncio.run(self.views[f"_op_{op}"](ctx))


@pytest.fixture
def notif():
    # Everything a test adds to sys.modules (the lazy package, the stubbed
    # binary_sensor) goes when this context restores it.
    with _loaded_notifications() as loaded:
        yield loaded


@pytest.fixture
def env(notif):
    """One user with a phone and two watches, and another user's watch."""
    return _Env(
        notif,
        {
            "p1": _phone("u1"),
            "w1": _watch("u1", owner="p1"),
            "w2": _watch("u1", owner="p1"),
            "p2": _phone("u2"),
            "w9": _watch("u2", owner="p2"),
        },
    )


def _register(env, signer: str, token: str, **extra) -> _Response:
    return env.call(
        "notifications_register",
        signer,
        {"device_token": token, "platform": "ios", **extra},
    )


# ── notifications_register ───────────────────────────────────────────────


def test_an_ios_token_files_under_the_phone_that_signed(env) -> None:
    reply = _register(env, "p1", "P1")
    assert reply.status == 200
    assert sorted(env.tokens.all_entries) == ["p1"]
    assert env.tokens.get_entry("p1", "ios").device_token == "P1"
    assert env.prebound == [("p1", "ios")]
    assert reply.body == {"ok": True, "platforms": ["ios"], "watches": 2, "fast_watches": 2}


def test_an_old_app_naming_its_watch_still_files_under_the_phone(env) -> None:
    env.tokens.register("w1", "W1", platform="watchos")
    reply = _register(env, "p1", "P1", companion_watch_id="w1")
    assert reply.status == 200
    assert env.tokens.get_entry("p1", "ios").device_token == "P1"
    assert env.tokens.get_entry("w1", "ios") is None
    # The reply speaks about the watch, with "ios" in it, as the old app expects.
    assert reply.body == {"ok": True, "platforms": ["ios", "watchos"], "delivery_mode": "mirror"}


def test_the_companion_check_still_refuses_another_user_s_watch(env) -> None:
    reply = _register(env, "p1", "P1", companion_watch_id="w9")
    assert reply.status == 403
    assert env.tokens.all_entries == {}


def test_the_companion_check_still_refuses_a_watch_another_phone_owns(env) -> None:
    env.secrets.entries["w3"] = _watch(None, owner="p2")
    assert _register(env, "p1", "P1", companion_watch_id="w3").status == 403


def test_registering_drops_the_phone_s_copy_under_a_watch(env) -> None:
    env.tokens.register("w1", "W1", platform="watchos")
    env.tokens.register("w1", "P1", platform="ios")
    _register(env, "p1", "P1")
    assert sorted(env.tokens.get_entries("w1")) == ["watchos"]
    assert env.tokens.get_entry("p1", "ios").device_token == "P1"


def test_a_watch_registration_is_unchanged(env) -> None:
    reply = env.call(
        "notifications_register", "w1", {"device_token": "W1", "platform": "watchos"}
    )
    assert env.tokens.get_entry("w1", "watchos").device_token == "W1"
    assert reply.body == {"ok": True, "platforms": ["watchos"], "delivery_mode": "mirror"}


# ── notifications_status ─────────────────────────────────────────────────


def test_status_for_a_phone_counts_its_user_s_watches_and_fast_ones(env) -> None:
    env.tokens.set_watch_metadata("w2", "delivery_mode", "direct")
    env.tokens.set_watch_metadata("w9", "delivery_mode", "mirror")
    _register(env, "p1", "P1")
    reply = env.call("notifications_status", "p1", {})
    assert reply.body == {"ok": True, "platforms": ["ios"], "watches": 2, "fast_watches": 1}


def test_status_for_a_phone_with_no_token_and_no_watch(env) -> None:
    env.secrets.entries["p3"] = _phone("u3")
    reply = env.call("notifications_status", "p3", {})
    assert reply.body == {"ok": True, "platforms": [], "watches": 0, "fast_watches": 0}


def test_status_for_an_unbound_phone_counts_the_watches_naming_it(env) -> None:
    env.secrets.entries["p4"] = _phone(None)
    env.secrets.entries["w4"] = _watch(None, owner="p4")
    reply = env.call("notifications_status", "p4", {})
    assert (reply.body["watches"], reply.body["fast_watches"]) == (1, 1)


def test_status_for_an_old_app_keeps_its_row_green(env) -> None:
    env.tokens.set_watch_metadata("w1", "delivery_mode", "mirror")
    _register(env, "p1", "P1")
    reply = env.call("notifications_status", "p1", {"companion_watch_id": "w1"})
    assert reply.body == {"ok": True, "platforms": ["ios"], "delivery_mode": "mirror"}


def test_status_for_an_old_app_without_a_token_has_no_ios(env) -> None:
    env.tokens.register("w1", "W1", platform="watchos")
    reply = env.call("notifications_status", "p1", {"companion_watch_id": "w1"})
    assert reply.body["platforms"] == ["watchos"]


def test_status_still_refuses_another_user_s_watch(env) -> None:
    assert env.call("notifications_status", "p1", {"companion_watch_id": "w9"}).status == 403


# ── send_test_notification ───────────────────────────────────────────────


def test_a_phone_s_test_push_routes_to_its_user_s_watches(env) -> None:
    _register(env, "p1", "P1")
    reply = env.call("send_test_notification", "p1", {})
    assert reply.body == {"ok": True, "sent": 1}
    assert env.delivered == [["w1", "w2"]]


def test_an_apple_only_home_s_test_push_is_unchanged(env) -> None:
    """Every watch of the iPhone's user, through the iPhone's own token for
    the mirror watch and the watch's own for the direct one, as before."""
    _register(env, "p1", "P1")
    env.tokens.register("w2", "W2", platform="watchos")
    env.tokens.set_watch_metadata("w2", "delivery_mode", "direct")
    reply = env.call("send_test_notification", "p1", {})
    assert reply.body == {"ok": True, "sent": 2}
    assert env.delivered == [["w1", "w2"]]
    assert env.pushes[-1]["routes"] == [("p1", "ios"), ("w2", "watchos")]
    assert env.notif.phone_family_watch_ids(env.secrets.all_entries, "p1") == (
        env.notif.phone_watch_ids(env.secrets.all_entries, "p1")
    )


def test_a_phone_with_no_watch_tests_itself(env) -> None:
    env.secrets.entries["p3"] = _phone("u3")
    _register(env, "p3", "P3")
    reply = env.call("send_test_notification", "p3", {})
    assert reply.body == {"ok": True, "sent": 1}
    assert env.delivered == [["p3"]]


def test_a_phone_with_no_token_anywhere_is_no_push_token(env) -> None:
    reply = env.call("send_test_notification", "p1", {})
    assert reply.body == {"ok": False, "reason": "no_push_token"}
    assert env.delivered == []


def test_an_old_app_s_test_push_targets_the_named_watch(env) -> None:
    """Its token now lives under the phone, and the watch routes to it."""
    _register(env, "p1", "P1", companion_watch_id="w1")
    reply = env.call("send_test_notification", "p1", {"companion_watch_id": "w1"})
    assert reply.body == {"ok": True, "sent": 1}
    assert env.delivered == [["w1"]]


def test_an_old_app_s_test_push_is_refused_for_another_user_s_watch(env) -> None:
    reply = env.call("send_test_notification", "p1", {"companion_watch_id": "w9"})
    assert reply.status == 403


def test_a_watch_s_test_push_targets_itself(env) -> None:
    env.tokens.register("w1", "W1", platform="watchos")
    env.tokens.set_watch_metadata("w1", "delivery_mode", "direct")
    reply = env.call("send_test_notification", "w1", {})
    assert reply.body == {"ok": True, "sent": 1}
    assert env.delivered == [["w1"]]


# ── pro_open_on_phone ────────────────────────────────────────────────────


def test_a_watch_asks_its_user_s_phone_to_show_pro(env) -> None:
    _register(env, "p1", "P1")
    _register(env, "p2", "P2")
    reply = env.call("pro_open_on_phone", "w1", {})
    assert reply.body == {"ok": True, "sent": 1}
    assert env.delivered == [["p1"]]


def test_a_watch_whose_user_has_no_phone_token_is_told_so(env) -> None:
    reply = env.call("pro_open_on_phone", "w1", {})
    assert reply.body == {"ok": False, "reason": "no_phone"}
    assert env.delivered == []


def test_a_phone_cannot_ask_for_pro_on_a_phone(env) -> None:
    _register(env, "p1", "P1")
    reply = env.call("pro_open_on_phone", "p1", {})
    assert reply.body == {"ok": False, "reason": "not_a_watch"}
    assert env.delivered == []


# ── the companion check: same user or nothing ────────────────────────────


def _companion_ops(env, signer: str, companion: str) -> dict[str, int]:
    """The status of every op that takes ``companion_watch_id``."""
    payload = {"companion_watch_id": companion}
    return {
        "notifications_register": _register(env, signer, "TOKEN", **payload).status,
        "notifications_status": env.call("notifications_status", signer, payload).status,
        "send_test_notification": env.call("send_test_notification", signer, payload).status,
        "watch_secret_status": env.call("watch_secret_status", signer, payload).status,
    }


def test_an_old_app_reads_whether_its_watch_key_is_registered(env) -> None:
    """Kept for app 3.0.x: its iPhone's Watch Integration Key row."""
    reply = env.call("watch_secret_status", "p1", {"companion_watch_id": "w1"})
    assert (reply.status, reply.body) == (200, {"ok": True, "registered": True})


def test_an_unbound_caller_cannot_reach_another_user_s_code_paired_watch(env) -> None:
    """A code-paired watch names no owning phone, and a legacy entry has no
    user, so neither old check fired: the caller could push to the watch and
    read its platforms."""
    env.secrets.entries["legacy"] = _phone(None)
    env.secrets.entries["w-code"] = _watch("u2", owner=None)
    env.tokens.register("w-code", "WC", platform="watchos")

    statuses = _companion_ops(env, "legacy", "w-code")
    assert statuses == dict.fromkeys(statuses, 403)
    assert env.delivered == []
    assert env.tokens.get_entry("legacy", "ios") is None


def test_an_unbound_caller_cannot_reach_an_unbound_watch(env) -> None:
    env.secrets.entries["legacy"] = _phone(None)
    env.secrets.entries["w-old"] = _watch(None, owner=None)
    statuses = _companion_ops(env, "legacy", "w-old")
    assert statuses == dict.fromkeys(statuses, 403)


def test_a_bound_caller_cannot_reach_an_unbound_watch(env) -> None:
    env.secrets.entries["w-old"] = _watch(None, owner=None)
    statuses = _companion_ops(env, "p1", "w-old")
    assert statuses == dict.fromkeys(statuses, 403)


def test_a_caller_cannot_name_a_device_with_no_entry(env) -> None:
    statuses = _companion_ops(env, "p1", "w-gone")
    assert statuses == dict.fromkeys(statuses, 403)


def test_a_caller_may_reach_a_code_paired_watch_of_its_own_user(env) -> None:
    env.secrets.entries["w-code"] = _watch("u1", owner=None)
    env.tokens.register("w-code", "WC", platform="watchos")
    statuses = _companion_ops(env, "p1", "w-code")
    assert statuses == dict.fromkeys(statuses, 200)


def test_an_unbound_caller_may_still_name_itself(env) -> None:
    env.secrets.entries["legacy"] = _watch(None, owner=None)
    reply = env.call("notifications_status", "legacy", {"companion_watch_id": "legacy"})
    assert reply.status == 200


def test_a_refusal_keeps_the_answer_older_apps_know(env) -> None:
    env.secrets.entries["legacy"] = _phone(None)
    reply = env.call("notifications_status", "legacy", {"companion_watch_id": "w9"})
    assert (reply.status, reply.text) == (403, "not authorized for companion watch")


# ── _deliver_push, pulled out of __init__.py ─────────────────────────────
#
# The real function, run against the real token store and routing, with a
# relay client that records each send. Covers audit L18 (what a send writes
# back once the device has a new token) and L19 (where a silent background
# push goes, and that it never carries a sound).


class _RelayClient:
    """Records every send; ``answer`` decides the reply, ``during`` runs mid-send."""

    def __init__(self, answer=(True, None, "production"), during=None) -> None:
        self.answer = answer
        self.during = during
        self.sends: list[dict] = []

    async def send_push(self, **kwargs):
        self.sends.append(kwargs)
        if self.during is not None:
            self.during()
        return self.answer


def _deliver_push_fn(notif: Any):
    source = _PKG_DIR / "__init__.py"
    tree = ast.parse(source.read_text(), filename=str(source))
    wanted = [
        node
        for node in tree.body
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))
        and node.name in ("_deliver_push", "_strip_none", "_device_label")
    ]
    assert len(wanted) == 3
    code = compile(
        ast.Module(body=wanted, type_ignores=[]),
        str(source),
        "exec",
        flags=__future__.annotations.compiler_flag,
        dont_inherit=True,
    )

    async def _no_uuid(_hass):
        return None

    namespace: dict[str, Any] = {
        "asyncio": asyncio,
        "_LOGGER": logging.getLogger("test_deliver_push"),
        "HomeAssistantError": _HomeAssistantError,
        "DOMAIN": "wrist_assistant",
        "dr": types.SimpleNamespace(async_get=lambda _hass: _DeviceRegistry()),
        "paired_device_name": paired_device_name,
        "_get_ha_instance_uuid": _no_uuid,
        "resolve_push_routes": notif.resolve_push_routes,
        "purge_dead_token": notif.purge_dead_token,
    }
    exec(code, namespace)  # noqa: S102
    return namespace["_deliver_push"]


class _DeviceRegistry:
    """One renamed device, "w2"; every other id has no device page."""

    def async_get_device(self, identifiers):
        if ("wrist_assistant", "watch_w2") in identifiers:
            return types.SimpleNamespace(name_by_user="Kitchen watch", name="Watch w2")
        return None


def _deliver(env, client: _RelayClient, **kwargs: Any) -> dict:
    data = types.SimpleNamespace(
        apns_client=client,
        notification_store=env.tokens,
        widget_secret_store=env.secrets,
    )
    deliver = _deliver_push_fn(env.notif)
    return asyncio.run(
        deliver(env.hass, data, title=kwargs.pop("title", "t"), message="m", **kwargs)
    )


def test_a_background_push_for_a_mirror_watch_goes_to_its_own_token_without_a_sound(
    env,
) -> None:
    env.tokens.register("p1", "P1", platform="ios")
    env.tokens.register("w1", "W1", platform="watchos")
    client = _RelayClient()

    result = _deliver(
        env, client, push_type="background", sound="Bell.caf", target_watch_ids=["w1"]
    )

    assert result["sent"] == 1
    assert [(s["watch_id"], s["device_token"]) for s in client.sends] == [("w1", "W1")]
    assert client.sends[0]["sound"] is None
    assert client.sends[0]["push_type"] == "background"


def test_a_background_push_with_only_a_phone_token_is_not_sent_to_the_phone(env) -> None:
    """Before, this went to the phone and still reported one sent."""
    env.tokens.register("p1", "P1", platform="ios")
    client = _RelayClient()

    with pytest.raises(_HomeAssistantError):
        _deliver(env, client, push_type="background", target_watch_ids=["w1"])
    assert client.sends == []


def test_an_alert_through_the_phone_still_gets_the_default_sound(env) -> None:
    env.tokens.register("p1", "P1", platform="ios")
    env.tokens.register("w1", "W1", platform="watchos")
    client = _RelayClient()

    _deliver(env, client, target_watch_ids=["w1"])

    assert [(s["watch_id"], s["sound"]) for s in client.sends] == [("p1", "default")]


def test_a_target_with_nothing_registered_is_named_in_the_error(env) -> None:
    with pytest.raises(_HomeAssistantError) as err:
        _deliver(env, _RelayClient(), target_watch_ids=["w2"])
    assert str(err.value).startswith("Kitchen watch has not registered")


def test_no_target_and_nothing_registered_says_to_pair_a_watch(env) -> None:
    with pytest.raises(_HomeAssistantError) as err:
        _deliver(env, _RelayClient())
    assert "Pair a watch in the HouseLit panel" in str(err.value)


def test_a_failed_send_names_the_device_not_its_id(env) -> None:
    env.secrets.entries["p1"].device_name = "Jesse's iPhone"
    env.tokens.register("p1", "P1", platform="ios")
    client = _RelayClient(answer=(False, "Unregistered", "production"))

    with pytest.raises(_HomeAssistantError) as err:
        _deliver(env, client, target_watch_ids=["w1"])
    assert "Jesse's iPhone: Unregistered" in str(err.value)
    assert "p1" not in str(err.value)


def test_a_dead_token_is_removed_after_an_alert(env) -> None:
    env.tokens.register("p1", "P1", platform="ios")
    env.tokens.register("w1", "W1", platform="watchos")
    client = _RelayClient(answer=(False, "Unregistered", "production"))

    with pytest.raises(_HomeAssistantError):
        _deliver(env, client, target_watch_ids=["w1"])
    assert env.tokens.get_entry("p1", "ios") is None


def test_a_token_registered_during_the_send_survives_a_dead_verdict(env) -> None:
    """The phone was reinstalled while the alert was at the relay. The
    verdict is about the old token; the new one is the phone's only way to
    get Fast alerts and must stay."""
    env.tokens.register("p1", "P1", platform="ios")
    client = _RelayClient(
        answer=(False, "Unregistered", "production"),
        during=lambda: env.tokens.register("p1", "P2", platform="ios"),
    )

    with pytest.raises(_HomeAssistantError):
        _deliver(env, client, target_watch_ids=["w1"])
    assert env.tokens.get_entry("p1", "ios").device_token == "P2"


def test_an_environment_flip_is_not_written_over_a_new_token(env) -> None:
    env.tokens.register("p1", "P1", platform="ios")
    client = _RelayClient(
        answer=(True, None, "development"),
        during=lambda: env.tokens.register("p1", "P2", platform="ios"),
    )

    _deliver(env, client, target_watch_ids=["w1"])
    entry = env.tokens.get_entry("p1", "ios")
    assert (entry.device_token, entry.environment) == ("P2", "production")


# ── the binary sensors' readers ──────────────────────────────────────────


def _binary_sensor_module(notif: Any) -> Any:
    """``binary_sensor.py`` with Home Assistant stubbed, sharing ``notif``."""
    pkg_name = notif.__name__.rpartition(".")[0]

    def stub(name: str, **attrs: Any) -> None:
        module = sys.modules.get(name) or types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)
        sys.modules[name] = module

    stub("homeassistant.components")
    stub("homeassistant.components.binary_sensor", BinarySensorEntity=object)
    stub("homeassistant.config_entries", ConfigEntry=object)
    stub("homeassistant.const", EntityCategory=types.SimpleNamespace(DIAGNOSTIC="diagnostic"))
    stub("homeassistant.core", HomeAssistant=object, callback=lambda f: f)
    stub("homeassistant.helpers.entity_registry")
    stub("homeassistant.helpers.entity_platform", AddEntitiesCallback=object)
    stub(f"{pkg_name}.const", DOMAIN="wrist_assistant", WristAssistantConfigEntry=object)
    stub(
        f"{pkg_name}.widget_secret_store",
        DEVICE_KIND_IPHONE="iphone",
        DEVICE_KIND_WATCH="watch",
        WidgetSecretStore=object,
        build_device_info=lambda *a, **k: None,
    )
    spec = importlib.util.spec_from_file_location(
        f"{pkg_name}.binary_sensor", _PKG_DIR / "binary_sensor.py"
    )
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def _sensor(cls: Any, env: _Env, **attrs: Any) -> Any:
    sensor = cls.__new__(cls)
    sensor._secret_store = env.secrets
    sensor._notification_store = env.tokens
    for key, value in attrs.items():
        setattr(sensor, key, value)
    return sensor


def test_the_iphone_sensor_reads_the_phone_s_own_token(env, notif) -> None:
    module = _binary_sensor_module(notif)
    sensor = _sensor(module.IPhonePushTokenRegisteredSensor, env, _iphone_id="p1")
    assert sensor.is_on is False
    _register(env, "p1", "P1")
    assert sensor.is_on is True


def test_the_iphone_sensor_still_reads_a_leftover_under_its_watch(env, notif) -> None:
    module = _binary_sensor_module(notif)
    sensor = _sensor(module.IPhonePushTokenRegisteredSensor, env, _iphone_id="p1")
    env.tokens.register("w1", "OLD", platform="ios")
    assert sensor.is_on is True


def test_the_watch_sensor_counts_the_phones_a_fast_alert_reaches(env, notif) -> None:
    module = _binary_sensor_module(notif)
    sensor = _sensor(module.WatchPushTokenRegisteredSensor, env, _watch_id="w1")
    env.tokens.register("w1", "W1", platform="watchos")
    assert sensor.extra_state_attributes["phones"] == 0
    _register(env, "p1", "P1")
    env.secrets.entries["p5"] = _phone("u1")
    _register(env, "p5", "P5")
    _register(env, "p2", "P2")  # another user's phone
    attrs = sensor.extra_state_attributes
    assert attrs["phones"] == 2
    assert attrs["platforms"] == ["watchos"]


# ── static: the capability ───────────────────────────────────────────────


def test_the_push_paired_by_user_capability_is_advertised() -> None:
    """The phone stops naming a watch only when it sees this."""
    init = (_PKG_DIR / "__init__.py").read_text()
    const = (_PKG_DIR / "const.py").read_text()
    assert "register_capability(PUSH_PAIRED_BY_USER_CAPABILITY)" in init
    assert 'PUSH_PAIRED_BY_USER_CAPABILITY = "push_paired_by_user"' in const


def test_setup_moves_the_ios_tokens_after_both_stores_load() -> None:
    """The move needs the secret store's entries, so it runs after both load."""
    init = (_PKG_DIR / "__init__.py").read_text()
    tokens_loaded = init.index("await notification_store.async_load()")
    secrets_loaded = init.index("await widget_secret_store.async_load()")
    moved = init.index(
        "notification_store.migrate_ios_tokens_to_phones(widget_secret_store.all_entries)"
    )
    assert tokens_loaded < moved and secrets_loaded < moved


def test_send_notification_routes_through_resolve_push_routes() -> None:
    init = (_PKG_DIR / "__init__.py").read_text()
    assert "routes = resolve_push_routes(" in init
    assert "_choose_token" not in init
