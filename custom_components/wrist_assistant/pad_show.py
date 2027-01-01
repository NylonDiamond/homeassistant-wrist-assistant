"""Home Assistant shows things on an iPad, and hears how that iPad is (app repo
docs/ipad_hub_plan_2027-01.md, section 6).

One thing waits for an iPad at a time. It rides every reply with a body to that
iPad as ``pad_show`` until the iPad answers with ``pad_shown``, for at most half
a minute, and it wakes only that iPad's parked poll. A reply can be lost on its
way, so what is not answered is sent again every two seconds; the iPad does each
``id`` once. A newer call takes the place of the one that waits.

``pad_report`` is the other way: whether somebody uses the iPad, which page is in
front and its battery, for the four entities in ``pad_show_entities.py``. Home
Assistant asks for it (``pad_report_wanted`` on a reply) whenever it has none of
an iPad it talks to, so it is there again after a restart. Both live in memory
only, and both stop for an iPad whose person turned ``wallFromHome`` off.

What is shown is the home's own and can be private: no log line has a word of it.
"""

from __future__ import annotations

import asyncio
import uuid
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass, field
from typing import Any

SHOWN = "shown"
BUSY = "busy"
LOCKED = "locked"
OFF = "off"
NOT_OPEN = "not_open"
RESULTS = (SHOWN, BUSY, LOCKED, OFF, NOT_OPEN)

# A thing waits so long for an iPad that is just being opened.
KEPT_S = 30
# The service waits so long for the answer of an iPad that is there.
ANSWER_S = 6
# And so long for one without a poll: the app may be coming back this moment.
COMING_S = 2.5
# Sent and not answered: the reply was lost. Once soon, as the app begins its
# poll anew when another page comes, and then with more patience.
SOON_S = 0.5
AGAIN_S = 2
SETTING = "wallFromHome"
MOST_PAGE_ID = 64


class PadShowError(Exception):
    """A refusal a signed op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass(frozen=True)
class PadReport:
    """How an iPad is, as it last said."""

    in_use: bool
    # The clock is up, or something the home shows over it.
    on_wall: bool
    page_id: str | None = None
    # Percent, None when the iPad does not know it.
    battery: int | None = None
    charging: bool | None = None


def read_report(payload: Mapping[str, Any]) -> PadReport:
    """A report off the wire, refused ``invalid`` when it is none."""
    in_use, on_wall = payload.get("in_use"), payload.get("on_wall")
    if not isinstance(in_use, bool) or not isinstance(on_wall, bool):
        raise PadShowError("invalid", "in_use and on_wall must be true or false")
    page_id = payload.get("page_id")
    if page_id is not None and (not isinstance(page_id, str) or not 0 < len(page_id) <= MOST_PAGE_ID):
        raise PadShowError("invalid", "page_id must be the id of a page")
    battery = payload.get("battery")
    if battery is not None and (isinstance(battery, bool) or not isinstance(battery, int) or not 0 <= battery <= 100):
        raise PadShowError("invalid", "battery must be a whole number from 0 to 100")
    charging = payload.get("charging")
    if charging is not None and not isinstance(charging, bool):
        raise PadShowError("invalid", "charging must be true or false")
    return PadReport(in_use, on_wall, page_id, battery, charging)


def find_page(pages: Iterable[Mapping[str, Any]], asked: str) -> Mapping[str, Any] | None:
    """The page a person means by a name or an id. An id is exact. Of several
    with the name, the one written the same way comes first, then a page made
    for an iPad, then the first in the iPad's order."""
    pages = list(pages)
    asked = asked.strip()
    for page in pages:
        if page["page_id"].casefold() == asked.casefold():
            return page
    wanted = " ".join(asked.split()).casefold()
    named = [page for page in pages if " ".join(page["name"].split()).casefold() == wanted]
    return min(named, key=lambda page: (page["name"] != asked, page.get("device_kind") != "ipad"), default=None)


@dataclass(eq=False)
class _Waiting:
    item: dict[str, Any]
    until: float
    answer: asyncio.Future[str]
    # On a reply since it was last due.
    is_sent: bool = False
    times: int = 0
    taken: asyncio.Event = field(default_factory=asyncio.Event)
    again: asyncio.TimerHandle | None = None


class PadShow:
    """What waits for each iPad, and what each one said of itself."""

    def __init__(self, loop: asyncio.AbstractEventLoop, *, listens: Callable[[str], bool]) -> None:
        self._loop = loop
        # Whether this is an iPad whose person lets the home show things on it.
        self._listens = listens
        self._is_polling: Callable[[str], bool] = lambda _device: False
        self._wake: Callable[[str], None] = lambda _device: None
        self._waiting: dict[str, _Waiting] = {}
        self._reports: dict[str, PadReport] = {}
        self._listeners: list[Callable[[str], None]] = []

    def bind(self, *, is_polling: Callable[[str], bool], wake: Callable[[str], None]) -> None:
        """The poll (``DeltaCoordinator.attach_pad_show``)."""
        self._is_polling, self._wake = is_polling, wake

    def listens(self, device_id: str) -> bool:
        return self._listens(device_id)

    # ── on the poll ───────────────────────────────────────────────────

    def _live(self, device_id: str) -> _Waiting | None:
        waiting = self._waiting.get(device_id)
        if waiting is not None and self._loop.time() >= waiting.until:
            self._end(device_id, waiting, NOT_OPEN)
            return None
        return waiting

    def is_due(self, device_id: str) -> bool:
        """Something waits that no reply carried yet, or too long ago."""
        waiting = self._live(device_id)
        return waiting is not None and not waiting.is_sent

    def poll_begins(self, device_id: str) -> None:
        """A new poll while the answer is still owed: the app may have dropped
        the one that carried it. Once more at once; the app does each once."""
        waiting = self._live(device_id)
        if waiting is not None and waiting.times == 1:
            waiting.is_sent = False

    def stamp(self, device_id: str, body: dict[str, Any]) -> None:
        """Put what waits for this device on a reply that goes to it."""
        waiting = self._live(device_id)
        if waiting is not None:
            body["pad_show"] = dict(waiting.item)
            waiting.is_sent = True
            waiting.taken.set()
            if waiting.again is not None:
                waiting.again.cancel()
            waiting.times += 1
            waiting.again = self._loop.call_later(SOON_S if waiting.times <= 2 else AGAIN_S, self._was_lost, device_id, waiting)
        if device_id not in self._reports and self._listens(device_id):
            body["pad_report_wanted"] = True

    def _was_lost(self, device_id: str, waiting: _Waiting) -> None:
        waiting.again = None
        if self._waiting.get(device_id) is waiting:
            waiting.is_sent = False
            self._wake(device_id)

    # ── showing ───────────────────────────────────────────────────────

    async def async_show(self, device_id: str, item: Mapping[str, Any]) -> str:
        """Show it and wait for what the iPad says, one of ``RESULTS``."""
        if not self._listens(device_id):
            return OFF
        before = self._waiting.get(device_id)
        if before is not None:
            # Something newer came before it was up.
            self._end(device_id, before, BUSY)
        waiting = _Waiting(
            item={"id": uuid.uuid4().hex, **item},
            until=self._loop.time() + KEPT_S,
            answer=self._loop.create_future(),
        )
        self._waiting[device_id] = waiting
        until = self._loop.time() + ANSWER_S
        if not self._is_polling(device_id):
            taken = self._loop.create_task(waiting.taken.wait())
            try:
                await asyncio.wait({taken, waiting.answer}, timeout=COMING_S, return_when=asyncio.FIRST_COMPLETED)
            finally:
                taken.cancel()
            if not waiting.taken.is_set() and not waiting.answer.done():
                return NOT_OPEN
        else:
            self._wake(device_id)
        # Not awaited itself: a cancelled automation leaves the future alone.
        await asyncio.wait({waiting.answer}, timeout=max(0.0, until - self._loop.time()))
        return waiting.answer.result() if waiting.answer.done() else NOT_OPEN

    def _end(self, device_id: str, waiting: _Waiting, result: str) -> None:
        if self._waiting.get(device_id) is waiting:
            del self._waiting[device_id]
        if waiting.again is not None:
            waiting.again.cancel()
            waiting.again = None
        if not waiting.answer.done():
            waiting.answer.set_result(result)

    def shown(self, device_id: str, show_id: Any, result: Any) -> dict[str, Any]:
        """``pad_shown``: what the iPad did with it. One that is no longer
        waited for is fine too: the answer was slow or came twice."""
        if not isinstance(show_id, str) or not show_id:
            raise PadShowError("invalid", "id must be the id of what was shown")
        if result not in RESULTS:
            raise PadShowError("invalid", f"result must be one of {', '.join(RESULTS)}")
        waiting = self._waiting.get(device_id)
        if waiting is not None and waiting.item["id"] == show_id:
            self._end(device_id, waiting, result)
        return {}

    # ── how the iPad is ───────────────────────────────────────────────

    def report(self, device_id: str, payload: Mapping[str, Any]) -> dict[str, Any]:
        """``pad_report``. One that comes after the person turned it off is
        not kept."""
        report = read_report(payload)
        if self._listens(device_id) and self._reports.get(device_id) != report:
            self._reports[device_id] = report
            self._tell(device_id)
        return {}

    def report_of(self, device_id: str) -> PadReport | None:
        return self._reports.get(device_id)

    @property
    def reported(self) -> list[str]:
        """The iPads that said how they are."""
        return list(self._reports)

    def keep_only(self, polling: Iterable[str]) -> None:
        """Forget what iPads said that have not polled for minutes."""
        polling = set(polling)
        for device_id in [one for one in self._reports if one not in polling]:
            self._drop_report(device_id)

    def settings_changed(self, device_id: str) -> None:
        """Its person may have turned it off, or its pages have other names."""
        if device_id not in self._reports:
            return
        if self._listens(device_id):
            self._tell(device_id)
        else:
            self._drop_report(device_id)

    def _drop_report(self, device_id: str) -> None:
        if self._reports.pop(device_id, None) is not None:
            self._tell(device_id)

    def async_add_listener(self, listener: Callable[[str], None]) -> Callable[[], None]:
        """Called with the id of an iPad when what it said changed."""
        self._listeners.append(listener)

        def remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return remove

    def _tell(self, device_id: str) -> None:
        for listener in list(self._listeners):
            listener(device_id)

    # ── going ─────────────────────────────────────────────────────────

    def forget(self, device_id: str) -> None:
        """The iPad is removed from the home."""
        waiting = self._waiting.get(device_id)
        if waiting is not None:
            self._end(device_id, waiting, NOT_OPEN)
        self._drop_report(device_id)

    def async_shutdown(self) -> None:
        for device_id, waiting in list(self._waiting.items()):
            self._end(device_id, waiting, NOT_OPEN)
        self._listeners.clear()
