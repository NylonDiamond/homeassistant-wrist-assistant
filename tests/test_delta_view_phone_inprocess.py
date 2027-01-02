"""In-process tests for ``WADeltaView`` with an iPhone signing the poll.

Phone pages (app repo docs/phone_pages_mvp_2026-10.md, step 1): an iPhone
holds the /v2/delta long poll for its own pages, signed with its own key. Four
fields on the poll belong to a watch and must never be acted on for a phone:
``device_token`` (it would land as a watchOS push token under the phone's id),
``delivery_mode``, ``complications_token`` (it would ack the phone's
complication store token; it reaches the coordinator as
``complications_seen`` instead) and ``voices_hash`` (it would ask the phone
for a voice list). From a phone they are ignored, not refused: the poll still
reaches the coordinator and answers. From a watch nothing changes.

The view is pulled out of ``wa_v2_views.py`` by name, the way
``test_v2_views_inprocess.py`` does it, and run in a namespace of stand-ins:
the HMAC check hands back the signer, and the coordinator, the token store
and the secret store record what they are asked. Its local
``from .api import ...`` resolves to a stand-in module of a package made for
the test.
"""

from __future__ import annotations

import __future__
import ast
import asyncio
import json
import logging
import re
import sys
import types
from pathlib import Path
from typing import Any

import pytest

from test_notification_tokens import _loaded_notifications

_MODULE = (
    Path(__file__).resolve().parents[1]
    / "custom_components"
    / "wrist_assistant"
    / "wa_v2_views.py"
)
_PKG = "wa_delta_view_test_pkg"
DOMAIN = "wrist_assistant"
WATCH = "watch-A"
PHONE = "iphone-1"
TOKEN = "ab" * 32
VOICES_HASH = "cd" * 32

_NAMES = {
    "WADeltaView",
    "_delta_over_caps",
    "_lean_request",
    "_held_revision",
    "_held_revisions",
    "_held_hash",
    "DELTA_MAX_BODY_BYTES",
    "DELTA_MAX_ENTITIES",
    "DELTA_MAX_TEMPLATES",
    "DELTA_MAX_TEMPLATE_CHARS",
    "DELTA_MAX_SUMMARY_ENTITIES",
    "DELTA_MAX_CUSTOM_ENTITIES",
    "_readable_whole",
    "_DELTA_TOKEN_MAX_CHARS",
}


class _Response:
    def __init__(self, status: int = 200, text: str = "", body: Any = None, **_: Any) -> None:
        self.status = status
        self.text = text
        self.body = body


class _Tokens:
    """The notification token store's two calls the poll makes, recorded."""

    def __init__(self) -> None:
        self.registered: list[tuple[str, str, str, str]] = []
        self.metadata: list[tuple[str, str, str]] = []

    def register(self, watch_id: str, token: str, *, platform: str, environment: str) -> str:
        self.registered.append((watch_id, token, platform, environment))
        return "new"

    def set_watch_metadata(self, watch_id: str, key: str, value: str) -> None:
        self.metadata.append((watch_id, key, value))


class _Coordinator:
    def __init__(self) -> None:
        self.polls: list[dict[str, Any]] = []

    async def handle_poll(self, **kwargs: Any) -> tuple[int, dict[str, Any]]:
        self.polls.append(kwargs)
        return 200, {"ok": True, "watch_config": {"pages": 3}}


class _Secrets:
    def __init__(self, entries: dict[str, Any]) -> None:
        self._entries = entries

        self.noted_phone_pages: list[str] = []

    def get(self, watch_id: str) -> Any:
        return self._entries.get(watch_id)

    def note_phone_pages(self, watch_id: str) -> bool:
        self.noted_phone_pages.append(watch_id)
        return True

    def note_move_end_heard(self, watch_id: str) -> bool:
        return False


def _entry(kind: str) -> Any:
    return types.SimpleNamespace(
        device_kind=kind,
        secret_bytes=b"k" * 32,
        secret_b64="aw==",
        user_id="alice",
    )


def _api_module() -> types.ModuleType:
    api = types.ModuleType(f"{_PKG}.api")
    api.DEFAULT_TIMEOUT_SECONDS = 25
    api.MAX_TIMEOUT_SECONDS = 55
    api.MIN_TIMEOUT_SECONDS = 5

    class HeldConfig:
        def __init__(self, **fields: Any) -> None:
            self.__dict__.update(fields)

    api.HeldConfig = HeldConfig
    return api


@pytest.fixture
def delta():
    saved = dict(sys.modules)
    pkg = types.ModuleType(_PKG)
    pkg.__path__ = []
    sys.modules[_PKG] = pkg
    sys.modules[f"{_PKG}.api"] = _api_module()
    prebound: list[tuple[str, str]] = []
    try:
        with _loaded_notifications() as notif_mod:
            is_iphone_entry = notif_mod.is_iphone_entry
        namespace: dict[str, Any] = {
            "__name__": f"{_PKG}.wa_v2_views",
            "__package__": _PKG,
            "Any": Any,
            "HomeAssistant": object,
            "HomeAssistantView": object,
            "Request": object,
            "Response": _Response,
            "WANonceCache": object,
            "WristAssistantData": object,
            "DOMAIN": DOMAIN,
            # The body cap is worked out from the designer tile template cap.
            "DELTA_MAX_DESIGN_TEMPLATE_CHARS": 16384,
            "DESIGN_TEMPLATE_PREFIX": "design_",
            "caller_for": lambda user_id, device_id: f"{user_id}/{device_id}",
            "_LOGGER": logging.getLogger("test_delta_view_phone"),
            "orjson": types.SimpleNamespace(
                loads=json.loads,
                dumps=lambda obj, option=None: json.dumps(obj).encode(),
                JSONDecodeError=ValueError,
                OPT_NON_STR_KEYS=0,
            ),
            "time": types.SimpleNamespace(time=lambda: 1_790_000_000),
            "gzip": types.SimpleNamespace(compress=lambda data, **_: data),
            "VOICES_HASH_RE": re.compile(r"[0-9a-f]{64}"),
            "WAHMACError": type(
                "WAHMACError",
                (Exception,),
                {"reason": property(lambda self: self.args[0] if self.args else "")},
            ),
            "USER_GONE_ERROR": "user_gone",
            "is_iphone_entry": is_iphone_entry,
            "sign_response": lambda *a, **k: "sig",
            "_log_signed_request_rejected": lambda *a, **k: None,
            "_note_signed_use": lambda *a, **k: None,
            "_user_gone_response": lambda *a, **k: _Response(status=403),
            "_not_allowed_response": lambda *a, **k: _Response(status=403),
            "log_push_token_registered": lambda *a, **k: None,
            "_prebind_relay_token": lambda _hass, _data, watch_id, platform: prebound.append(
                (watch_id, platform)
            ),
        }

        reads: list[Any] = []

        async def _read_capped_body(request: Any, _limit: int) -> bytes:
            reads.append(request)
            return request.body

        def precheck_wa_request(request: Any, secrets: Any) -> None:
            if secrets.get(request.signer) is None:
                raise namespace["WAHMACError"]("unknown_watch")

        namespace["precheck_wa_request"] = precheck_wa_request
        namespace["refusal_reply"] = lambda _err: ("Unauthorized", "text/plain")

        async def _async_bound_user_refusal(*_a: Any) -> None:
            return None

        def validate_wa_request(request: Any, _body: bytes, _secrets: Any, _nonces: Any) -> Any:
            return types.SimpleNamespace(
                watch_id=request.signer, op="delta", version=2, algo="hmac-sha256", nonce="n1"
            )

        namespace["_read_capped_body"] = _read_capped_body
        namespace["_async_bound_user_refusal"] = _async_bound_user_refusal
        namespace["validate_wa_request"] = validate_wa_request

        tree = ast.parse(_MODULE.read_text(), filename=str(_MODULE))
        wanted = [
            node
            for node in tree.body
            if (
                isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef))
                and node.name in _NAMES
            )
            or (
                isinstance(node, ast.Assign)
                and isinstance(node.targets[0], ast.Name)
                and node.targets[0].id in _NAMES
            )
        ]
        assert len(wanted) == len(_NAMES)
        code = compile(
            ast.Module(body=wanted, type_ignores=[]),
            str(_MODULE),
            "exec",
            flags=__future__.annotations.compiler_flag,
            dont_inherit=True,
        )
        exec(code, namespace)  # noqa: S102

        tokens = _Tokens()
        coordinator = _Coordinator()
        secrets = _Secrets({WATCH: _entry("watch"), PHONE: _entry("iphone")})
        domain_data = types.SimpleNamespace(
            widget_secret_store=secrets,
            notification_store=tokens,
            coordinator=coordinator,
        )
        hass = types.SimpleNamespace(data={DOMAIN: domain_data})
        view = namespace["WADeltaView"](hass, object())
        yield types.SimpleNamespace(
            view=view,
            tokens=tokens,
            coordinator=coordinator,
            prebound=prebound,
            secrets=secrets,
            reads=reads,
        )
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


def _poll(delta, signer: str, **fields: Any) -> _Response:
    body = {"config_hash": "x", "entities": ["light.kitchen"], "timeout": 0, **fields}
    request = types.SimpleNamespace(
        signer=signer, body=json.dumps(body).encode(), headers={}
    )
    return asyncio.run(delta.view.post(request))


def test_a_phone_s_poll_files_no_push_token_and_no_delivery_mode(delta) -> None:
    reply = _poll(delta, PHONE, device_token=TOKEN, delivery_mode="direct")
    # Ignored, not refused: the poll reached the coordinator and answered.
    assert reply.status == 200
    assert json.loads(reply.body) == {"ok": True, "watch_config": {"pages": 3}}
    assert [poll["watch_id"] for poll in delta.coordinator.polls] == [PHONE]
    assert delta.tokens.registered == []
    assert delta.tokens.metadata == []
    assert delta.prebound == []


def test_every_poll_tells_the_secret_store_who_polled(delta) -> None:
    """The store marks an iPhone that polls as itself as one whose app shows
    its own pages (and ignores a watch), so the view hands it every signer."""
    _poll(delta, PHONE)
    _poll(delta, WATCH)
    assert delta.secrets.noted_phone_pages == [PHONE, WATCH]


def test_a_watch_s_poll_still_files_both(delta) -> None:
    reply = _poll(
        delta,
        WATCH,
        device_token=TOKEN,
        apns_environment="development",
        delivery_mode="direct",
    )
    assert reply.status == 200
    assert delta.tokens.registered == [(WATCH, TOKEN, "watchos", "development")]
    assert delta.tokens.metadata == [(WATCH, "delivery_mode", "direct")]
    assert delta.prebound == [(WATCH, "watchos")]


def test_a_phone_s_poll_is_served_as_its_own(delta) -> None:
    """The phone's id, never a watch's, reaches the coordinator, with the
    revisions it holds."""
    _poll(delta, PHONE, watch_config={"pages": 2, "behavior": 1})
    [poll] = delta.coordinator.polls
    assert poll["watch_id"] == PHONE
    assert poll["entities"] == ["light.kitchen"]
    assert poll["held"].watch_config == {"pages": 2, "behavior": 1}


def test_a_phone_s_poll_hands_on_its_token_as_seen_and_no_voices_hash(delta) -> None:
    """The coordinator would file a ``complications_token`` as the phone's
    complication ack and answer the hash with ``voices_wanted``. The token
    reaches it as ``complications_seen`` (phone_complications_wake), never
    as the ack, and the hash as absent."""
    reply = _poll(delta, PHONE, complications_token=7, voices_hash=VOICES_HASH)
    assert reply.status == 200
    [poll] = delta.coordinator.polls
    assert poll["watch_id"] == PHONE
    assert poll["complications_token"] is None
    assert poll["complications_seen"] == 7
    assert poll["voices_hash"] is None


def test_a_watch_s_poll_still_hands_on_both(delta) -> None:
    _poll(delta, WATCH, complications_token=7, voices_hash=VOICES_HASH)
    [poll] = delta.coordinator.polls
    assert poll["watch_id"] == WATCH
    assert poll["complications_token"] == 7
    assert poll["complications_seen"] is None
    assert poll["voices_hash"] == VOICES_HASH


def test_a_phone_s_poll_hands_on_the_addresses_hash_it_holds(delta) -> None:
    """An iPhone reports the addresses hash it holds under ``addresses``, as a
    watch does, so its lean replies can leave the hash out when it matches."""
    _poll(delta, PHONE, addresses="a" * 16, lean=True)
    _poll(delta, WATCH, addresses="b" * 16)
    phone, watch = delta.coordinator.polls
    assert (phone["watch_id"], phone["held"].addresses) == (PHONE, "a" * 16)
    assert (watch["watch_id"], watch["held"].addresses) == (WATCH, "b" * 16)


def test_a_poll_hands_on_the_way_it_holds_and_an_older_app_s_hands_on_none(delta) -> None:
    """``who`` is "" before an app holds its first way. Junk reads as that, so it
    is told again. Asking at all says that its app knows ways (who.py)."""
    noted: list[str] = []

    async def note(watch_id: str) -> None:
        noted.append(watch_id)

    delta.view._hass.data[DOMAIN].who = types.SimpleNamespace(async_note_knows=note)
    for fields in ({"who": ""}, {"who": "a" * 16}, {"who": 7}, {}):
        _poll(delta, PHONE, **fields)
    assert [poll["held"].who for poll in delta.coordinator.polls] == ["", "a" * 16, "", None]
    assert noted == [PHONE] * 3


def test_a_stranger_s_poll_is_refused_before_its_body_is_read(delta) -> None:
    """The header checks run first, as for v2/action, so a client that knows
    no paired watch never makes Home Assistant read a body of up to 3.5 MB."""
    reply = _poll(delta, "stranger")
    assert reply.status == 401
    assert delta.reads == []
    assert delta.coordinator.polls == []


def _reader(monkeypatch, delta, hidden: set[str] | None) -> None:
    """The device's user may read all but ``hidden``; None: no such user."""
    consts = types.ModuleType("homeassistant.auth.permissions.const")
    consts.POLICY_READ = "read"
    for name in ("homeassistant", "homeassistant.auth", "homeassistant.auth.permissions"):
        monkeypatch.setitem(sys.modules, name, types.ModuleType(name))
    monkeypatch.setitem(sys.modules, consts.__name__, consts)

    async def async_get_user(user_id: str) -> Any:
        assert user_id == "alice"
        if hidden is None:
            return None
        return types.SimpleNamespace(
            permissions=types.SimpleNamespace(check_entity=lambda eid, policy: policy == "read" and eid not in hidden)
        )

    delta.view._hass.auth = types.SimpleNamespace(async_get_user=async_get_user)


def test_whole_entities_are_all_those_the_user_may_read(delta, monkeypatch) -> None:
    _reader(monkeypatch, delta, {"lock.safe"})
    _poll(delta, WATCH, whole_entities=["sensor.a", "lock.safe", 7, ""])
    _poll(delta, WATCH, whole_entities=[f"sensor.n{n}" for n in range(400)])
    _reader(monkeypatch, delta, None)
    _poll(delta, WATCH, whole_entities=["sensor.a"])
    # Absent or no list: none. Without the entities: neither moves.
    _poll(delta, WATCH)
    _poll(delta, WATCH, whole_entities="sensor.a")
    _poll(delta, WATCH, entities=None, whole_entities=["sensor.a"])
    polls = [poll["whole_entities"] for poll in delta.coordinator.polls]
    assert polls[0] == ["sensor.a"]
    assert len(polls[1]) == 400
    assert polls[2:] == [[], None, None, None]
