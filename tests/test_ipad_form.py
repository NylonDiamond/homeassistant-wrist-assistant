"""An iPad: the ``form`` a device says beside its kind and platform.

An iPad pairs as the ``iphone`` kind on ``ios``, so every rule and every older
app keeps working. ``form: "ipad"`` gives it its own model, name and words
(``device_platform.py``), and ``screen_size`` comes with it. These cover where
the two are read and kept (pairing by code and by QR code, ``register_secret``,
``update_metadata``, the secret store file, ``stored_metadata``), what the
device page shows, and that an iPad is not taken for the phone a watch hangs
on. A device that says no form is held by the older suites, unchanged.
"""

from __future__ import annotations

import asyncio
import base64
import types
from pathlib import Path
from typing import Any

import pytest
from device_lookup_loader import paired_device_name, show_reported_device
from platform_names import device_platform_module
from test_notification_tokens import _loaded_notifications
from test_pair_redeem import _offer, _redeem, _redeem_body, env, sealed  # noqa: F401 (fixtures)
from test_pair_requests import loaded_pair_module
from test_pairing_ws import pairing_env
from test_widget_secret_user_binding import (
    ALICE,
    _loaded_store,
    _post,
    _register_view_class,
    _update_metadata,
)

_SRC = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
SECRET = base64.b64encode(b"s" * 32).decode("ascii")
PUBLIC_KEY = base64.b64encode(bytes(range(1, 33))).decode("ascii")
IPHONE_LABEL = "iphone-self-provision"
SIZE = "1180x820"
# Words no version knows, and things that are not a word at all.
UNKNOWN = ("tablet", "iphone", "", 7, True, ["ipad"], {"a": 1})


@pytest.fixture(scope="module")
def platform_mod():
    return device_platform_module()


@pytest.fixture
def store():
    with _loaded_store() as store_mod:
        yield store_mod.WidgetSecretStore(object())


async def _now(value: Any) -> Any:
    return value


# ── the rules ────────────────────────────────────────────────────────────


def test_only_an_iphone_kind_on_ios_can_be_an_ipad(platform_mod) -> None:
    mod = platform_mod
    assert mod.parse_form(" iPad ") == "ipad"
    assert all(mod.parse_form(raw) is None for raw in (None, *UNKNOWN))
    assert mod.resolve_form("iphone", None, "ipad") == "ipad"
    assert mod.resolve_form("iphone", "ios", "ipad") == "ipad"
    assert mod.resolve_form("iphone", "android", "ipad") is None
    assert mod.resolve_form("watch", None, "ipad") is None
    assert mod.is_ipad_entry(types.SimpleNamespace(device_kind="iphone", form="ipad"))
    assert not mod.is_ipad_entry(types.SimpleNamespace(device_kind="iphone"))
    assert not mod.is_ipad_entry(None)


def test_an_ipad_has_its_own_model_name_and_noun(platform_mod) -> None:
    mod = platform_mod
    assert mod.device_model("iphone", None, "ipad") == "iPad"
    assert mod.default_device_name("iphone", None, "1a2b3c4d-rest", "ipad") == "iPad 1a2b3c4d"
    assert mod.device_noun("iphone", None, "ipad") == "iPad"
    # What does not fit changes nothing.
    assert mod.device_model("watch", None, "ipad") == "Apple Watch"
    # It still counts with the phones, as it did before it said so.
    assert "iPad" in mod.PHONE_MODELS and "iPad" not in mod.WATCH_MODELS


def test_the_selector_filters_offer_an_ipad() -> None:
    for path in (
        _SRC / "services.yaml",
        _SRC / "blueprints" / "script" / "watch_notification.yaml",
        _SRC.parents[1] / "blueprints" / "script" / "wrist_assistant" / "watch_notification.yaml",
    ):
        assert "              model: iPad\n" in path.read_text(), path


# ── pairing ──────────────────────────────────────────────────────────────


def test_a_code_pairing_reads_the_form_and_the_size() -> None:
    with loaded_pair_module() as mod:
        assert "form" in mod.PAIR_START_FIELDS and "screen_size" in mod.PAIR_START_FIELDS
        body = {"watch_id": "pad-1", "public_key_b64": PUBLIC_KEY, "kind": "iphone", "screen_size": SIZE}
        start, error = mod.validate_pair_start({**body, "form": "ipad"})
        assert error is None
        assert (start.fields.form, start.fields.screen_size) == ("ipad", SIZE)
        for raw in UNKNOWN:
            start, error = mod.validate_pair_start({**body, "form": raw})
            assert error is None and start.fields.form is None, raw
        # A watch that says it is one stays a watch, and still pairs.
        start, error = mod.validate_pair_start(
            {"watch_id": "w-1", "public_key_b64": PUBLIC_KEY, "form": "ipad"}
        )
        assert error is None and start.fields.form is None


def test_a_confirmed_code_stores_an_ipad() -> None:
    with pairing_env() as penv:
        start, error = penv.pair_mod.validate_pair_start(
            {
                "watch_id": "pad-1",
                "public_key_b64": PUBLIC_KEY,
                "kind": "iphone",
                "form": "ipad",
                "screen_size": SIZE,
            }
        )
        assert error is None
        pending = penv.pair_store.start(
            start.fields, remote="192.168.1.9", kind=start.kind, public_key=start.public_key
        )
        looked, refusal = penv.ws.lookup_code(
            penv.pair_store, penv.secret_store, pending.code, user_id="root"
        )
        assert refusal is None
        assert (looked["kind"], looked["form"], looked["screen_size"]) == ("iphone", "ipad", SIZE)
        # The watch's code is the only one a phone may confirm, and the
        # refusal names what the code is for.
        _none, refusal = penv.ws.lookup_code(
            penv.pair_store, penv.secret_store, pending.code, user_id="root", only_kind="watch"
        )
        assert refusal[1].startswith("This code is for an iPad, not a watch.")
        _reply, refusal = asyncio.run(
            penv.ws.async_confirm_code(
                penv.hass,
                penv.pair_store,
                penv.secret_store,
                pending.code,
                user_id="root",
                caller_is_admin=True,
                replace=False,
                allow_remote=False,
            )
        )
        assert refusal is None
        # A sealed pairing is stored when the iPad fetches its box.
        asyncio.run(
            penv.ws.async_pair_status(penv.hass, penv.pair_store, penv.secret_store, "pad-1")
        )
        entry = penv.secret_store.get("pad-1")
        assert (entry.device_kind, entry.device_form, entry.screen_size) == ("iphone", "ipad", SIZE)


def test_a_redeemed_qr_code_stores_an_ipad(env) -> None:  # noqa: F811
    offer = _offer(env)
    body = _redeem_body(env, offer, form="ipad", screen_size=SIZE)
    reply = _redeem(env, body)
    assert reply.status == 200, reply.body
    entry = env.penv.secret_store.get(body["device_id"])
    assert (entry.form, entry.screen_size) == ("ipad", SIZE)
    assert offer.form == "ipad"


def test_a_form_the_redeem_does_not_know_still_pairs(env) -> None:  # noqa: F811
    body = _redeem_body(env, _offer(env), form="tablet")
    assert _redeem(env, body).status == 200
    assert env.penv.secret_store.get(body["device_id"]).form is None


def test_register_secret_stores_the_form_and_the_size(store) -> None:
    hass = types.SimpleNamespace(
        data={"wrist_assistant": types.SimpleNamespace(widget_secret_store=store)}
    )
    view_env = types.SimpleNamespace(store=store, view=_register_view_class()(hass))
    body = {"watch_id": "pad-1", "label": IPHONE_LABEL, "form": "ipad", "screen_size": SIZE}
    assert _post(view_env, body, ALICE).status == 200
    entry = store.get("pad-1")
    assert (entry.device_kind, entry.device_platform) == ("iphone", "ios")
    assert (entry.device_form, entry.screen_size) == ("ipad", SIZE)
    assert _post(view_env, {**body, "watch_id": "p-2", "form": "fridge"}, ALICE).status == 200
    assert store.get("p-2").form is None


# ── the secret store ─────────────────────────────────────────────────────


def test_the_file_carries_a_form_only_once_one_was_said(store) -> None:
    store.register("ip-1", SECRET, IPHONE_LABEL)
    store.register("pad-1", SECRET, IPHONE_LABEL, form="ipad", screen_size=SIZE)
    saved = store._serialize()
    assert "form" not in saved["secrets"]["ip-1"]
    assert saved["secrets"]["pad-1"]["form"] == "ipad"
    saved["secrets"]["odd"] = {**saved["secrets"]["pad-1"], "form": 7}
    store._store.async_load = lambda: _now(saved)
    store._secrets.clear()
    asyncio.run(store.async_load())
    assert store.get("pad-1").device_form == "ipad"
    assert store.get("ip-1").device_form is None
    assert store.get("odd").form is None


def test_a_registration_naming_no_form_keeps_what_the_ipad_said(store) -> None:
    store.register("pad-1", SECRET, IPHONE_LABEL, form="ipad", screen_size=SIZE)
    assert store.register("pad-1", SECRET, IPHONE_LABEL) == "idempotent"
    entry = store.get("pad-1")
    assert (entry.form, entry.screen_size) == ("ipad", SIZE)


def test_an_ipad_paired_as_an_iphone_becomes_one_at_its_next_report(store) -> None:
    store.register("pad-1", SECRET, IPHONE_LABEL, app_version="3.2.1")
    store.register("w-1", SECRET, "watch-code-pair")
    heard: list[bool] = []
    store._listeners.append(lambda: heard.append(True))
    for raw in UNKNOWN:
        store.update_metadata("pad-1", form=raw)
        assert store.get("pad-1").form is None
    assert heard == []
    store.update_metadata("pad-1", form="ipad", screen_size=SIZE)
    assert (store.get("pad-1").device_form, store.get("pad-1").screen_size) == ("ipad", SIZE)
    assert heard == [True]
    # Saying nothing, or a word not known, leaves it.
    store.update_metadata("pad-1", app_version="3.3.0")
    store.update_metadata("pad-1", form="tablet")
    assert store.get("pad-1").form == "ipad"
    # A watch never becomes one.
    store.update_metadata("w-1", form="ipad")
    assert store.get("w-1").form is None


def test_the_metadata_op_echoes_the_form_only_to_an_ipad(store) -> None:
    meta_env = types.SimpleNamespace(store=store)
    store.register("ip-1", SECRET, IPHONE_LABEL)
    store.register("pad-1", SECRET, IPHONE_LABEL)
    assert "form" not in _update_metadata(meta_env, "ip-1", {"app_version": "3.3.0"}).body
    reply = _update_metadata(meta_env, "pad-1", {"form": "ipad", "screen_size": SIZE})
    assert reply.status == 200
    assert (reply.body["form"], reply.body["screen_size"]) == ("ipad", SIZE)


def test_stored_metadata_gives_an_ipad_its_form_and_size_back(store) -> None:
    store.register("ip-1", SECRET, IPHONE_LABEL, screen_size="402x874")
    store.register("pad-1", SECRET, IPHONE_LABEL)
    # Nothing new for an iPhone, and nothing for an iPad that has not said.
    assert store.stored_metadata("ip-1") == {"app_version": "", "model": ""}
    assert store.stored_metadata("pad-1") == {"app_version": "", "model": ""}
    store.update_metadata("pad-1", form="ipad", screen_size=SIZE)
    assert store.stored_metadata("pad-1") == {
        "app_version": "",
        "model": "",
        "form": "ipad",
        "screen_size": SIZE,
    }


def test_the_model_an_app_reports_is_kept_and_given_back(store) -> None:
    meta_env = types.SimpleNamespace(store=store)
    store.register("ip-1", SECRET, IPHONE_LABEL)
    heard: list[bool] = []
    store._listeners.append(lambda: heard.append(True))
    assert _update_metadata(meta_env, "ip-1", {"model": " iPhone18,1 "}).status == 200
    assert heard == [True]
    assert store.stored_metadata("ip-1")["model"] == "iPhone18,1"
    # Saying nothing leaves it, and so does a registration, which never says it.
    _update_metadata(meta_env, "ip-1", {"app_version": "3.3.0", "model": ""})
    store.register("ip-1", SECRET, IPHONE_LABEL, app_version="3.3.1")
    assert store.get("ip-1").model == "iPhone18,1"
    assert store._serialize()["secrets"]["ip-1"]["model"] == "iPhone18,1"
    # The file of a device that has not said is the one it always was.
    store.register("ip-2", SECRET, IPHONE_LABEL)
    assert "model" not in store._serialize()["secrets"]["ip-2"]
    assert _update_metadata(meta_env, "ip-1", {"model": "x" * 300}).status == 400


# ── the device page ──────────────────────────────────────────────────────


class _Registry:
    def __init__(self, **device: Any) -> None:
        self.device = types.SimpleNamespace(id="dev-1", **device)
        self.updates: list[dict[str, Any]] = []

    def async_get_device(self, **_: Any) -> Any:
        return self.device

    def async_update_device(self, _id: str, **changes: Any) -> None:
        self.updates.append(changes)


def _entry(form: str | None = None, name: str | None = None):
    return types.SimpleNamespace(
        device_kind="iphone", platform=None, form=form, device_name=name
    )


def test_the_device_page_turns_from_an_iphone_into_an_ipad() -> None:
    pad = "1a2b3c4d5e6f"
    unnamed = _Registry(name="iPhone 1a2b3c4d", model="iPhone")
    show_reported_device(unnamed, pad, None, _entry("ipad"))
    assert unnamed.updates == [{"name": "iPad 1a2b3c4d", "model": "iPad"}]
    named = _Registry(name="iPhone 1a2b3c4d", model="iPhone")
    show_reported_device(named, pad, "iPad Air 11-inch", _entry("ipad"))
    assert named.updates == [{"name": "iPad Air 11-inch", "model": "iPad"}]
    done = _Registry(name="Kitchen", model="iPad")
    show_reported_device(done, pad, None, _entry("ipad"))
    assert done.updates == []


def test_the_device_page_of_an_iphone_gets_only_its_name() -> None:
    phone = _Registry(name="iPhone 1a2b3c4d", model="iPhone")
    show_reported_device(phone, "1a2b3c4d5e6f", "Jo's iPhone", _entry())
    show_reported_device(phone, "1a2b3c4d5e6f", None, _entry())
    assert phone.updates == [{"name": "Jo's iPhone"}]


def test_an_ipad_with_no_name_is_called_an_ipad() -> None:
    assert paired_device_name(None, _entry("ipad"), "abcdef1234") == "iPad abcdef12"
    assert paired_device_name(None, _entry(), "abcdef1234") == "iPhone abcdef12"


# ── push ─────────────────────────────────────────────────────────────────


@pytest.fixture(scope="module")
def notif():
    with _loaded_notifications() as loaded:
        yield loaded


def _device(kind: str, form: str | None = None, owner: str | None = None):
    return types.SimpleNamespace(
        device_kind=kind, user_id="u1", owner_iphone_id=owner, platform=None, form=form
    )


# The iPad's id sorts first, so an order by id alone would put it in front.
HOME = {"a-pad": _device("iphone", "ipad"), "phone": _device("iphone"), "aw": _device("watch")}


def _tokens(mod, spec: dict[str, dict[str, str]]) -> dict:
    return {
        store_id: {
            platform: mod.TokenEntry(device_token=token, platform=platform, environment="production")
            for platform, token in by_platform.items()
        }
        for store_id, by_platform in spec.items()
    }


def _sends(mod, secrets, tokens, modes=None, targets=("aw",)):
    routes = mod.resolve_push_routes(secrets, _tokens(mod, tokens), modes or {}, list(targets))
    return [route.store_id for route in routes]


def test_an_ipad_is_never_the_phone_a_watch_hangs_on(notif) -> None:
    assert notif.owning_phone_id(HOME, "aw") == "phone"
    assert notif.owning_phone_id({k: HOME[k] for k in ("a-pad", "aw")}, "aw") is None


def test_an_iphone_comes_before_an_ipad(notif) -> None:
    tokens = {"a-pad": {"ios": "PD"}, "phone": {"ios": "PH"}, "aw": {"watchos": "AW"}}
    assert notif.watch_phone_ids(HOME, _tokens(notif, tokens), "aw") == ["phone", "a-pad"]
    # Both show the alert, and the iPhone brings it to the wrist.
    assert _sends(notif, HOME, tokens) == ["phone", "a-pad"]
    assert _sends(notif, HOME, tokens, {"aw": "direct"}) == ["aw"]


def test_a_watch_is_not_left_out_when_only_the_ipad_takes_alerts(notif) -> None:
    tokens = {"a-pad": {"ios": "PD"}, "aw": {"watchos": "AW"}}
    assert _sends(notif, HOME, tokens) == ["aw", "a-pad"]
    # With no token of its own there is only the iPad to show it.
    assert _sends(notif, HOME, {"a-pad": {"ios": "PD"}}) == ["a-pad"]
    assert _sends(notif, HOME, tokens, targets=("a-pad",)) == ["a-pad"]
