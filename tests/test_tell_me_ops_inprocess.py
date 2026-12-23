"""In-process tests for the four Tell me when ops in ``wa_v2_views.py``.

The handlers are pulled out of the module by name with ``ast``, as in
``test_push_ops_inprocess.py``, and run against the real engine
(``tell_me_when.py``) over the ``FakeHooks`` of ``test_tell_me_when.py``.
They cover the reply shapes of the plan's section 5, the status of every
refusal, and that the four ops are registered.
"""

from __future__ import annotations
import __future__

import ast
import asyncio
import sys
import types
from pathlib import Path
from typing import Any

import pytest
from test_tell_me_when import _PKG, Env, loaded_module

_MODULE = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "wa_v2_views.py"
_NAMES = ("_tell_me_op", "_op_alert_choices", "_op_alert_subscribe", "_op_alert_list", "_op_alert_cancel")
_OPS = ("alert_choices", "alert_subscribe", "alert_list", "alert_cancel")
NOT_PERMITTED_STATUS = 409


class _Response:
    def __init__(self, status: int = 200, body: Any = None) -> None:
        self.status = status
        self.body = body


def _handlers() -> dict[str, Any]:
    tree = ast.parse(_MODULE.read_text(), filename=str(_MODULE))

    def wanted_node(node: ast.stmt) -> bool:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            return node.name in _NAMES
        return isinstance(node, ast.Assign) and any(
            isinstance(target, ast.Name) and target.id == "_TELL_ME_STATUS" for target in node.targets
        )

    wanted = [node for node in tree.body if wanted_node(node)]
    assert len(wanted) == len(_NAMES) + 1
    code = compile(
        ast.Module(body=wanted, type_ignores=[]),
        str(_MODULE),
        "exec",
        flags=__future__.annotations.compiler_flag,
        dont_inherit=True,
    )
    namespace: dict[str, Any] = {
        "__name__": f"{_PKG}.wa_v2_views",
        "__package__": _PKG,
        "Any": Any,
        "Response": _Response,
        "NOT_PERMITTED_STATUS": NOT_PERMITTED_STATUS,
    }
    exec(code, namespace)  # noqa: S102
    return namespace


class OpsEnv(Env):
    def __init__(self, mod) -> None:
        super().__init__(mod)
        self.views = _handlers()
        self.domain_data = types.SimpleNamespace(tell_me_when=self.engine)

    def call(self, op: str, payload: Any, signer: str = "w1", user: str | None = "u1") -> _Response:
        ctx = types.SimpleNamespace(
            domain_data=self.domain_data,
            payload=payload,
            watch_id=signer,
            user_id=user,
            op=op,
            signed_json=lambda body, status=200: _Response(status=status, body=body),
        )
        response = asyncio.run(self.views[f"_op_{op}"](ctx))
        self.hooks.drain()
        return response

    def refusal(self, response: _Response, status: int, code: str) -> None:
        assert response.status == status, response.body
        assert set(response.body) == {"ok", "error", "message"}
        assert response.body["ok"] is False
        assert response.body["error"] == code
        assert isinstance(response.body["message"], str) and response.body["message"]


@pytest.fixture
def env():
    with loaded_module() as mod:
        environment = OpsEnv(mod)
        environment.hooks.put(
            "cover.garage_door", "closed", {"device_class": "garage", "friendly_name": "Garage Door"}
        )
        environment.hooks.put(
            "sensor.freezer_temperature",
            "-18",
            {"device_class": "temperature", "unit_of_measurement": "°C", "friendly_name": "Freezer"},
        )
        yield environment
        environment.hooks.drain()
        assert f"{_PKG}.tell_me_when" in sys.modules


def test_the_four_ops_are_registered() -> None:
    tree = ast.parse(_MODULE.read_text(), filename=str(_MODULE))
    table = next(
        node
        for node in tree.body
        if isinstance(node, ast.AnnAssign)
        and isinstance(node.target, ast.Name)
        and node.target.id == "_OP_HANDLERS"
    )
    pairs = {
        key.value: ast.unparse(value)
        for key, value in zip(table.value.keys, table.value.values, strict=True)
        if isinstance(key, ast.Constant)
    }
    for op in _OPS:
        assert pairs[op] == f"_op_{op}"


def test_choices_reply(env) -> None:
    response = env.call("alert_choices", {"entity_id": "cover.garage_door"})
    assert response.status == 200
    body = response.body
    assert set(body) == {"ok", "entity_id", "name", "choices", "alerts"}
    assert body["ok"] is True and body["name"] == "Garage Door" and body["alerts"] == []
    assert body["choices"][1] == {
        "id": "left_open_10",
        "kind": "state",
        "label": "Open for 10 min",
        "short": "10 min",
        "short_detail": "still open",
        "repeat": "every",
        "level": "time-sensitive",
        "action_label": "Close Garage Door",
    }
    freezer = env.call("alert_choices", {"entity_id": "sensor.freezer_temperature"}).body["choices"][0]
    assert freezer["value"] == -10 and freezer["unit"] == "°C"
    assert freezer["adjust"] == {"min": -30, "max": 5, "step": 1}
    assert freezer["label"] == "Warmer than -10°"


def test_subscribe_list_and_cancel_replies(env) -> None:
    response = env.call(
        "alert_subscribe",
        {"entity_id": "sensor.freezer_temperature", "choice": "warmer", "repeat": "every", "value": -12},
    )
    assert response.status == 200
    assert set(response.body) == {"ok", "alert", "updated"}
    alert = response.body["alert"]
    assert response.body["updated"] is False
    assert alert["value"] == -12 and alert["label"] == "Warmer than -12°" and alert["unit"] == "°C"
    again = env.call(
        "alert_subscribe",
        {"entity_id": "sensor.freezer_temperature", "choice": "warmer", "repeat": "once", "value": -11},
    ).body
    assert again["updated"] is True and again["alert"]["id"] == alert["id"]
    env.call("alert_subscribe", {"entity_id": "cover.garage_door", "choice": "opens", "repeat": "every"})
    listed = env.call("alert_list", {}, signer="p1").body
    assert set(listed) == {"ok", "rev", "alerts"}
    assert listed["rev"] == 3
    assert [(a["name"], a["repeat"]) for a in listed["alerts"]] == [("Garage Door", "every"), ("Freezer", "once")]
    # Choices name this person's alerts on that tile.
    assert [a["id"] for a in env.call("alert_choices", {"entity_id": "sensor.freezer_temperature"}).body["alerts"]] == [
        alert["id"]
    ]
    removed = env.call("alert_cancel", {"id": alert["id"]}, signer="p1")
    assert removed.status == 200 and removed.body == {"ok": True, "removed": 1}
    assert env.call("alert_cancel", {"tile": "cover.garage_door"}).body == {"ok": True, "removed": 1}
    assert env.call("alert_list", {}).body == {"ok": True, "rev": 5, "alerts": []}


def test_refusals_and_their_statuses(env, monkeypatch) -> None:
    env.refusal(env.call("alert_choices", {}), 400, "invalid")
    env.refusal(env.call("alert_choices", {"entity_id": "cover.nope"}), 404, "not_found")
    env.refusal(env.call("alert_subscribe", {"entity_id": "cover.garage_door"}), 400, "invalid")
    env.refusal(
        env.call("alert_subscribe", {"entity_id": "cover.garage_door", "choice": "opens", "repeat": "often"}),
        400,
        "invalid",
    )
    env.refusal(
        env.call("alert_subscribe", {"entity_id": "cover.garage_door", "choice": "melts", "repeat": "once"}),
        400,
        "no_choice",
    )
    env.refusal(
        env.call(
            "alert_subscribe",
            {"entity_id": "sensor.freezer_temperature", "choice": "warmer", "repeat": "every", "value": 40},
        ),
        400,
        "invalid",
    )
    env.refusal(
        env.call("alert_subscribe", {"entity_id": "cover.nope", "choice": "opens", "repeat": "every"}),
        404,
        "not_found",
    )
    env.hooks.read_refused.add(("u2", "cover.garage_door"))
    env.refusal(
        env.call(
            "alert_subscribe",
            {"entity_id": "cover.garage_door", "choice": "opens", "repeat": "every"},
            signer="w9",
            user="u2",
        ),
        409,
        "not_permitted",
    )
    env.refusal(env.call("alert_choices", {"entity_id": "cover.garage_door"}, signer="w9", user="u2"), 409, "not_permitted")
    monkeypatch.setattr(env.mod, "PER_USER", 0)
    env.refusal(
        env.call("alert_subscribe", {"entity_id": "cover.garage_door", "choice": "opens", "repeat": "every"}),
        409,
        "too_many",
    )
    env.refusal(env.call("alert_cancel", {"id": "tm_000000000000"}), 404, "no_alert")
    env.refusal(env.call("alert_cancel", {"tile": "cover.garage_door"}), 404, "no_alert")
    env.refusal(env.call("alert_cancel", {}), 400, "invalid")


def test_another_person_s_alert_is_invisible(env) -> None:
    alert = env.call(
        "alert_subscribe", {"entity_id": "cover.garage_door", "choice": "opens", "repeat": "every"}
    ).body["alert"]
    assert env.call("alert_list", {}, signer="w9", user="u2").body["alerts"] == []
    env.refusal(env.call("alert_cancel", {"id": alert["id"]}, signer="w9", user="u2"), 404, "no_alert")
    assert env.call("alert_choices", {"entity_id": "cover.garage_door"}, signer="w9", user="u2").body["alerts"] == []


def test_every_op_says_unavailable_without_the_engine(env) -> None:
    env.domain_data.tell_me_when = None
    for op in _OPS:
        env.refusal(env.call(op, {}), 503, "unavailable")
