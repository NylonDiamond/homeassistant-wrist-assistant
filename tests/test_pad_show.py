"""What Home Assistant shows on an iPad (``pad_show.py``): one thing waits at a
time, it reaches that iPad and no other, a lost reply is sent again, and the
words of its actions and blueprints."""

from __future__ import annotations

import asyncio
import importlib.util
import json
import re
import sys
from pathlib import Path
from typing import Any

import pytest
import yaml

from test_delta_lean_inprocess import _poll, coordinator  # noqa: F401 (a fixture)

_ROOT = Path(__file__).resolve().parents[1]
_SRC = _ROOT / "custom_components" / "wrist_assistant"

_spec = importlib.util.spec_from_file_location("wa_pad_show", _SRC / "pad_show.py")
ps = importlib.util.module_from_spec(_spec)
sys.modules["wa_pad_show"] = ps
_spec.loader.exec_module(ps)

PAD, OTHER = "pad-1", "pad-2"
CLOCK = {"kind": "clock"}


class _Poll:
    """An iPad's polls: what each reply would carry."""

    def __init__(self, pads: Any, is_open: bool = True) -> None:
        self.pads, self.is_open, self.woken = pads, is_open, []
        pads.bind(is_polling=lambda pad: self.is_open and pad == PAD, wake=self.woken.append)

    def reply(self, pad: str = PAD) -> dict[str, Any]:
        body: dict[str, Any] = {}
        self.pads.stamp(pad, body)
        return body


def _run(monkeypatch, work, *, is_open=True, listens=lambda _pad: True, **times) -> None:
    for name, seconds in {"ANSWER_S": 0.3, "COMING_S": 0.1, "SOON_S": 0.05, "AGAIN_S": 0.05, "KEPT_S": 1, **times}.items():
        monkeypatch.setattr(ps, name, seconds)

    async def run() -> None:
        pads = ps.PadShow(asyncio.get_running_loop(), listens=listens)
        await asyncio.wait_for(work(pads, _Poll(pads, is_open)), 5)
        pads.async_shutdown()

    asyncio.run(run())


def _call(pads, item=CLOCK, pad=PAD) -> asyncio.Task[str]:
    return asyncio.create_task(pads.async_show(pad, item))


def test_it_waits_for_what_the_ipad_says(monkeypatch) -> None:
    async def work(pads, poll) -> None:
        call = _call(pads, {"kind": "page", "page_id": "A"})
        await asyncio.sleep(0)
        assert poll.woken == [PAD] and pads.is_due(PAD) and not pads.is_due(OTHER)
        assert "pad_show" not in poll.reply(OTHER)
        item = poll.reply()["pad_show"]
        assert item == {"id": item["id"], "kind": "page", "page_id": "A"} and not pads.is_due(PAD)
        # A reply that goes out for another reason carries it too, until it is answered.
        assert poll.reply()["pad_show"] == item
        assert pads.shown(PAD, item["id"], "locked") == {}
        assert await call == "locked" and "pad_show" not in poll.reply()
        # The answer came twice, or another iPad says it.
        assert pads.shown(PAD, item["id"], "shown") == {} and pads.shown(OTHER, item["id"], "shown") == {}

    _run(monkeypatch, work)


def test_a_newer_one_takes_its_place(monkeypatch) -> None:
    async def work(pads, poll) -> None:
        first = _call(pads)
        await asyncio.sleep(0)
        old = poll.reply()["pad_show"]["id"]
        second = _call(pads, {"kind": "camera", "camera": "camera.door"})
        await asyncio.sleep(0)
        assert await first == "busy" and pads.is_due(PAD)
        new = poll.reply()["pad_show"]
        assert new["kind"] == "camera" and new["id"] != old
        # The slow answer to the first is not one to the second.
        pads.shown(PAD, old, "shown")
        assert not second.done()
        pads.shown(PAD, new["id"], "shown")
        assert await second == "shown"

    _run(monkeypatch, work)


def test_one_every_moment_never_piles_up(monkeypatch) -> None:
    async def work(pads, poll) -> None:
        calls = [_call(pads, {"kind": "message", "message": str(n)}) for n in range(50)]
        await asyncio.sleep(0.01)
        item = poll.reply()["pad_show"]
        assert item["message"] == "49" and len(pads._waiting) == 1
        pads.shown(PAD, item["id"], "shown")
        assert [await call for call in calls] == ["busy"] * 49 + ["shown"]

    _run(monkeypatch, work)


def test_the_next_poll_has_it_once_more_at_once(monkeypatch) -> None:
    """The app drops a poll whose page it just left, and the reply with it."""

    async def work(pads, poll) -> None:
        pads.poll_begins(PAD)
        call = _call(pads)
        await asyncio.sleep(0)
        first = poll.reply()["pad_show"]
        pads.poll_begins(PAD)
        assert pads.is_due(PAD) and poll.reply()["pad_show"] == first
        # Once: an iPad that does not answer is not asked without a pause.
        pads.poll_begins(PAD)
        assert not pads.is_due(PAD)
        pads.shown(PAD, first["id"], "shown")
        assert await call == "shown"
        pads.poll_begins(PAD)
        assert not pads.is_due(PAD)

    _run(monkeypatch, work)


def test_a_lost_reply_is_sent_again(monkeypatch) -> None:
    async def work(pads, poll) -> None:
        call = _call(pads)
        await asyncio.sleep(0)
        first = poll.reply()["pad_show"]
        assert not pads.is_due(PAD)
        await asyncio.sleep(0.08)
        assert pads.is_due(PAD) and poll.woken == [PAD, PAD]
        # The same one, so an iPad that did have it does nothing twice.
        assert poll.reply()["pad_show"] == first
        pads.shown(PAD, first["id"], "shown")
        assert await call == "shown"
        await asyncio.sleep(0.08)
        assert poll.woken == [PAD, PAD]

    _run(monkeypatch, work)


def test_an_ipad_without_a_poll(monkeypatch) -> None:
    async def work(pads, poll) -> None:
        loop = asyncio.get_running_loop()
        start = loop.time()
        assert await pads.async_show(PAD, CLOCK) == "not_open"
        assert loop.time() - start < 0.25
        # It opens a moment later and still gets it.
        assert poll.reply()["pad_show"]["kind"] == "clock"

    _run(monkeypatch, work, is_open=False)


def test_a_poll_that_starts_a_moment_later(monkeypatch) -> None:
    async def work(pads, poll) -> None:
        call = _call(pads)
        await asyncio.sleep(0.05)
        item = poll.reply()["pad_show"]
        await asyncio.sleep(0.12)
        assert not call.done()
        pads.shown(PAD, item["id"], "shown")
        assert await call == "shown"

    _run(monkeypatch, work, is_open=False)


def test_it_is_gone_after_half_a_minute(monkeypatch) -> None:
    async def work(pads, poll) -> None:
        assert await pads.async_show(PAD, CLOCK) == "not_open"
        await asyncio.sleep(0.1)
        assert not pads.is_due(PAD) and "pad_show" not in poll.reply()

    _run(monkeypatch, work, KEPT_S=0.35)


def test_a_cancelled_automation_leaves_nothing_broken(monkeypatch) -> None:
    async def work(pads, poll) -> None:
        call = _call(pads)
        await asyncio.sleep(0)
        call.cancel()
        await asyncio.sleep(0)
        pads.shown(PAD, poll.reply()["pad_show"]["id"], "shown")
        again = _call(pads)
        await asyncio.sleep(0)
        pads.shown(PAD, poll.reply()["pad_show"]["id"], "shown")
        assert await again == "shown"

    _run(monkeypatch, work)


def test_off_removed_and_unloaded(monkeypatch) -> None:
    on = {"is": False}

    async def work(pads, poll) -> None:
        assert await pads.async_show(PAD, CLOCK) == "off" and poll.woken == []
        pads.report(PAD, {"in_use": True, "on_wall": False})
        assert pads.report_of(PAD) is None and "pad_report_wanted" not in poll.reply()
        on["is"] = True
        pads.report(PAD, {"in_use": True, "on_wall": False})
        call = _call(pads)
        await asyncio.sleep(0)
        pads.forget(PAD)
        assert await call == "not_open" and pads.report_of(PAD) is None
        call = _call(pads)
        await asyncio.sleep(0)
        pads.async_shutdown()
        assert await call == "not_open"

    _run(monkeypatch, work, listens=lambda _pad: on["is"])


@pytest.mark.parametrize("bad", [(None, "shown"), ("", "shown"), (3, "shown"), ("x", "gone"), ("x", None), ("x", ["shown"])])
def test_an_answer_that_is_none(monkeypatch, bad) -> None:
    async def work(pads, _poll) -> None:
        with pytest.raises(ps.PadShowError) as caught:
            pads.shown(PAD, *bad)
        assert caught.value.code == "invalid"

    _run(monkeypatch, work)


# ── how the iPad is ──────────────────────────────────────────────────────


def test_reports_are_asked_for_kept_and_forgotten(monkeypatch) -> None:
    async def work(pads, poll) -> None:
        told: list[str] = []
        stop = pads.async_add_listener(told.append)
        assert poll.reply() == {"pad_report_wanted": True}
        said = {"in_use": True, "on_wall": False, "page_id": "A", "battery": 80, "charging": True}
        pads.report(PAD, said)
        pads.report(PAD, said)
        assert told == [PAD] and poll.reply() == {}
        assert pads.report_of(PAD) == ps.PadReport(True, False, "A", 80, True)
        pads.keep_only([PAD, OTHER])
        assert told == [PAD]
        # Five minutes without a poll.
        pads.keep_only([OTHER])
        assert told == [PAD, PAD] and pads.report_of(PAD) is None and poll.reply() == {"pad_report_wanted": True}
        pads.report(PAD, {"in_use": False, "on_wall": True})
        stop()
        pads.forget(PAD)
        assert told == [PAD] * 3

    _run(monkeypatch, work)


@pytest.mark.parametrize("bad", [
    {}, {"in_use": 1, "on_wall": True}, {"in_use": True}, {"in_use": True, "on_wall": True, "battery": 101},
    {"in_use": True, "on_wall": True, "battery": True}, {"in_use": True, "on_wall": True, "battery": 0.5},
    {"in_use": True, "on_wall": True, "charging": "yes"}, {"in_use": True, "on_wall": True, "page_id": "x" * 65},
    {"in_use": True, "on_wall": True, "page_id": ""},
])
def test_a_report_that_is_none(bad) -> None:
    with pytest.raises(ps.PadShowError):
        ps.read_report(bad)


# ── which page ───────────────────────────────────────────────────────────


def _page(page_id: str, name: str, kind: str = "iphone") -> dict[str, str]:
    return {"page_id": page_id, "name": name, "device_kind": kind}


PAGES = [_page("A1", "Home"), _page("B2", "Kids  Room"), _page("C3", "Home", "ipad"), _page("D4", "home"), _page("E5", "B2")]


@pytest.mark.parametrize(("asked", "found"), [
    ("Home", "C3"), ("home", "D4"), ("HOME", "C3"), (" kids room ", "B2"), ("b2", "B2"), ("c3", "C3"), ("Garage", None), ("", None),
])
def test_a_page_by_name_or_id(asked, found) -> None:
    page = ps.find_page(PAGES, asked)
    assert (page and page["page_id"]) == found


# ── on the poll ──────────────────────────────────────────────────────────


def test_it_wakes_the_poll_of_that_ipad_only(coordinator) -> None:  # noqa: F811
    _module, hass, coord = coordinator
    hass.states.set("light.lean", "off")

    async def poll(pad: str, since: Any = None, timeout: int = 5) -> dict[str, Any]:
        status, body = await _poll(coord, watch_id=pad, since=since, entities=["light.lean"], timeout=timeout, lean=True, epoch=coord.epoch)
        return body if status == 200 else {}

    async def run() -> None:
        pads = ps.PadShow(asyncio.get_running_loop(), listens=lambda pad: pad == PAD)
        coord.attach_pad_show(pads)
        first = {pad: await poll(pad, timeout=0) for pad in (PAD, OTHER)}
        assert first[PAD]["pad_report_wanted"] is True and "pad_report_wanted" not in first[OTHER]
        parked = {pad: asyncio.create_task(poll(pad, body["next_cursor"])) for pad, body in first.items()}
        await asyncio.sleep(0.05)
        start = asyncio.get_running_loop().time()
        call = _call(pads)
        body = await asyncio.wait_for(parked[PAD], 1)
        # Nobody waits for the rest of a burst.
        assert asyncio.get_running_loop().time() - start < 0.1
        assert not parked[OTHER].done()
        pads.shown(PAD, body["pad_show"]["id"], "shown")
        assert await call == "shown"
        parked[OTHER].cancel()
        # One that came between two polls is there at once.
        call = _call(pads)
        await asyncio.sleep(0)
        body = await asyncio.wait_for(poll(PAD, body["next_cursor"]), 1)
        pads.report(PAD, {"in_use": False, "on_wall": True})
        # The device is removed.
        coord.drop_session(PAD)
        assert await call == "not_open" and pads.report_of(PAD) is None
        pads.async_shutdown()

    asyncio.run(run())


# ── the words ────────────────────────────────────────────────────────────


class _Loader(yaml.SafeLoader):
    """``!input name`` as its name, as Home Assistant's own loader keeps it."""


_Loader.add_constructor("!input", lambda loader, node: f"!{loader.construct_scalar(node)}")
OWN = ("show_page", "show_camera", "show_message", "show_clock")


def _text(value: Any) -> list[str]:
    if isinstance(value, dict):
        return [line for one in value.values() for line in _text(one)]
    return [value] if isinstance(value, str) else []


def test_every_action_has_its_words() -> None:
    services = yaml.safe_load((_SRC / "services.yaml").read_text())
    strings = json.loads((_SRC / "strings.json").read_text())
    assert strings == json.loads((_SRC / "translations" / "en.json").read_text())
    assert set(strings["services"]) == set(OWN)
    for name in OWN:
        words = strings["services"][name]
        assert set(words["fields"]) == set(services[name]["fields"]), name
        assert services[name]["fields"]["target"]["required"] is True
        for line in _text(words):
            assert not re.search(r"[–—]|watch_|entity_id|JSON|payload", line), line
            assert line[0].isupper() or line.startswith("iPad"), line


@pytest.mark.parametrize("name", ["ipad_camera_on_motion.yaml", "ipad_page_at_a_time.yaml"])
def test_the_blueprints(name) -> None:
    path = _SRC / "blueprints" / "automation" / name
    copy = _ROOT / "blueprints" / "automation" / "wrist_assistant" / name
    text = path.read_text()
    assert text == copy.read_text() and "–" not in text and "—" not in text
    document = yaml.load(text, Loader=_Loader)  # noqa: S506 (a SafeLoader)
    head = document["blueprint"]
    assert head["source_url"].endswith(f"blueprints/automation/wrist_assistant/{name}")
    used = set(re.findall(r"!input (\w+)", text))
    assert used == set(head["input"])
    services = yaml.safe_load((_SRC / "services.yaml").read_text())
    action = document["actions"][0]
    fields = services[action["action"].removeprefix("wrist_assistant.")]["fields"]
    assert set(action["data"]) <= set(fields) and action["continue_on_error"] is True
    for field, given in action["data"].items():
        assert head["input"][given[1:]]["selector"] == fields[field]["selector"], field
