"""Ready-made Room and Music pages (``ready_page.py``) and the signed
``ready_page_choices`` and ``ready_page_add``.

``tests/fixtures/ready_page/ready_page.json`` holds the pages made here for a
made up home. The panel's ``ready-page-fixture.test.ts`` reads them and checks
each tile against its own Add tile. Write it again with
``WA_UPDATE_FIXTURES=1 pytest tests/test_ready_page.py``.
"""

from __future__ import annotations

import asyncio
import json
import os
import types
from pathlib import Path
from typing import Any

import pytest
import test_home_map_page_add as base

_FIXTURE = Path(__file__).resolve().parent / "fixtures" / "ready_page" / "ready_page.json"
ROOM = "living_room"
GROUPING = 524288 + 4


def _row(entity_id: str, name: str, **extra: Any) -> dict[str, Any]:
    return {
        "id": entity_id, "name": name, "area_id": ROOM, "device_class": None, "device_id": None,
        "entity_category": None, "hidden": False, "platform": None, **extra,
    }


def _state(state: str, **attributes: Any) -> dict[str, Any]:
    return {"state": state, "attributes": attributes}


DIM = {"supported_color_modes": ["brightness"], "brightness": 120}


def _home() -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    rows = [
        _row("climate.lr", "Living Room Thermostat"),
        _row("light.ceiling", "Living Room Ceiling"),
        _row("light.sofa", "Living Room Sofa"),
        _row("light.shelf", "Living Room Shelf"),
        _row("light.plug", "Porch lamp"),
        _row("light.all", "Living Room Lights"),
        _row("cover.left", "Living Room Left Shade", device_class="shade"),
        _row("cover.right", "Living Room Right Shade", device_class="shade"),
        _row("media_player.lr_cast", "Living Room Speaker", platform="cast"),
        _row("media_player.lr", "Living Room Speaker", platform="music_assistant"),
        _row("media_player.tv", "Living Room TV", device_class="tv", platform="webostv"),
        _row("fan.lr", "Living Room Fan"),
        _row("binary_sensor.window", "Living Room Window", device_class="window"),
        _row("binary_sensor.motion", "Living Room Motion", device_class="motion"),
        _row("sensor.t", "Living Room Temperature", device_class="temperature"),
        _row("switch.mode", "Night mode", entity_category="config"),
        _row("light.hidden", "Hidden", hidden=True),
        _row("light.kitchen", "Kitchen", area_id="kitchen"),
        _row("media_player.kitchen", "Kitchen", area_id="kitchen", platform="music_assistant"),
    ]
    states = {
        "climate.lr": _state("heat", temperature=70),
        "light.ceiling": _state("on", **DIM),
        "light.sofa": _state("off", supported_color_modes=["color_temp"]),
        "light.shelf": _state("on", **DIM),
        "light.plug": _state("on", supported_color_modes=["onoff"]),
        "light.all": _state("on", **DIM, entity_id=["light.ceiling", "light.sofa"]),
        "cover.left": _state("open", current_position=70),
        "cover.right": _state("closed", current_position=0),
        "media_player.lr_cast": _state("idle", supported_features=4),
        "media_player.lr": _state("playing", supported_features=GROUPING),
        "media_player.tv": _state("on"),
        "fan.lr": _state("off"),
        "binary_sensor.window": _state("off"),
        "media_player.kitchen": _state("idle", supported_features=GROUPING),
    }
    return rows, states


def _ids():
    count = 0

    def make() -> str:
        nonlocal count
        count += 1
        return f"00000000-0000-4000-8000-{count:012X}"

    return make


@pytest.fixture
def ready():
    with base._loaded():
        base._load("starter_page")
        yield base._load("ready_page")


def _tiles(page: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {tile["entityId"]: tile for tile in page["items"]}


def _bottom(page: dict[str, Any]) -> int:
    return max(tile["gridRow"] + tile["rowSpan"] for tile in page["items"])


def _overlaps(page: dict[str, Any]) -> list[tuple[int, int]]:
    seen: set[tuple[int, int]] = set()
    twice = []
    for tile in page["items"]:
        assert tile["gridCol"] + tile["colSpan"] <= 12
        for col in range(tile["gridCol"], tile["gridCol"] + tile["colSpan"]):
            for row in range(tile["gridRow"], tile["gridRow"] + tile["rowSpan"]):
                if (col, row) in seen:
                    twice.append((col, row))
                seen.add((col, row))
    return twice


# ── the room ─────────────────────────────────────────────────────────────


def test_a_rooms_things_leave_out_doubles_and_what_nobody_taps(ready) -> None:
    rows, states = _home()
    assert [row["id"] for row in ready.room_rows(ROOM, rows, states)] == [
        "climate.lr", "light.ceiling", "light.sofa", "light.shelf", "light.plug",
        # light.all is only lamps already listed, and of the two players with
        # one name Music Assistant's stays.
        "cover.left", "cover.right", "media_player.lr", "media_player.tv", "fan.lr",
        "binary_sensor.window",
    ]


def test_a_room_page_puts_each_thing_where_the_mock_has_it(ready) -> None:
    rows, states = _home()
    page = ready.new_room_page("p", "Living Room", "Living Room", ready.room_rows(ROOM, rows, states), states, _ids())
    tiles = _tiles(page)
    assert not _overlaps(page)
    place = lambda e: (tiles[e]["gridCol"], tiles[e]["gridRow"], tiles[e]["colSpan"], tiles[e]["rowSpan"])
    assert place("climate.lr") == (0, 0, 12, 3)
    assert tiles["climate.lr"]["tileControl"] == "steps"
    # The lights that dim, side by side, by name.
    assert [place(f"light.{n}")[0] for n in ("ceiling", "shelf", "sofa")] == [0, 4, 8]
    assert {tiles[f"light.{n}"]["tileControl"] for n in ("ceiling", "shelf", "sofa")} == {"slider"}
    assert place("cover.left")[2:] == place("cover.right")[2:] == (6, 2)
    assert tiles["cover.left"]["tileControl"] == "steps"
    assert place("media_player.lr")[2:] == (12, 2)
    assert tiles["media_player.lr"]["tileControl"] == "player"
    # The rest are small buttons, three across.
    for entity_id in ("light.plug", "media_player.tv", "fan.lr", "binary_sensor.window"):
        assert place(entity_id)[2:] == (4, 2)
        assert "tileControl" not in tiles[entity_id]
    assert tiles["light.ceiling"]["customLabel"] == "Ceiling"
    assert page["name"] == "Living Room"
    assert page["switcherIcon"] == "sofa.fill"
    assert _bottom(page) <= ready.SCREEN_ROWS["iphone"]


def test_a_watchs_page_has_the_same_tiles_lower_ones_where_the_screen_is_shared(ready) -> None:
    rows, states = _home()
    things = ready.room_rows(ROOM, rows, states)
    speakers = ready.speaker_rows(rows, states)
    for make in (
        lambda **kw: ready.new_room_page("p", "R", "Living Room", things, states, _ids(), **kw),
        lambda **kw: ready.new_music_page("p", "Music", speakers, set(states), _ids(), **kw),
    ):
        phone, watch = make(device_kind="iphone"), make(device_kind="watch")
        assert phone == make(), "an iPhone's page is what every page was"
        assert not _overlaps(watch)
        assert [t["id"] for t in watch["items"]] == [t["id"] for t in phone["items"]]
        assert [t["colSpan"] for t in watch["items"]] == [t["colSpan"] for t in phone["items"]]
        assert _bottom(watch) < _bottom(phone)
        assert all(
            t["colSpan"] >= 3 and t["rowSpan"] >= 3
            for t in watch["items"]
            if t.get("tileControl") in ("slider", "speaker")
        )
    for bad in ("tablet", None, ["watch"]):
        with pytest.raises(ready.ReadyPageError) as err:
            ready.build_ready_page(None, "room", "p", lambda: "x", device_kind=bad)
        assert err.value.code == "invalid"


def test_the_lights_line_counts_this_pages_lights_and_all_off_turns_those_off(ready) -> None:
    rows, states = _home()
    page = ready.new_room_page("p", "R", "Living Room", ready.room_rows(ROOM, rows, states), states, _ids())
    line, off = [tile for tile in page["items"] if tile["entityId"].startswith("template.")]
    lights = ["light.ceiling", "light.shelf", "light.sofa", "light.plug"]
    assert all(f'"{light}"' in line["templateString"] for light in lights)
    assert off["templateTaps"][0]["service"] == "light.turn_off"
    assert sorted(off["templateTaps"][0]["entity"].split(", ")) == sorted(lights)
    assert (line["colSpan"], off["colSpan"], line["gridRow"]) == (8, 4, off["gridRow"])
    # One light alone needs neither.
    one = ready.new_room_page("p", "R", "", [_row("light.ceiling", "Ceiling")], states, _ids())
    assert [tile["entityId"] for tile in one["items"]] == ["light.ceiling"]


def test_many_lights_get_small_and_no_row_has_one_left_over(ready) -> None:
    assert ready.split_even(5, 4) == [3, 2]
    assert ready.split_even(9, 4) == [3, 3, 3]
    assert ready.split_even(0, 4) == []
    for count in range(1, 20):
        rows = [_row(f"light.l{n}", f"Lamp {n:02}") for n in range(count)]
        states = {row["id"]: _state("on", **DIM) for row in rows}
        page = ready.new_room_page("p", "R", "R", rows, states, _ids())
        assert not _overlaps(page), count
        sliders = [t for t in page["items"] if t.get("tileControl") == "slider"]
        assert len(sliders) == min(count, ready.MAX_SLIDERS)
        # A slider needs 3 by 3 (``TileSliderRules``).
        assert all(t["colSpan"] >= 3 and t["rowSpan"] >= 4 for t in sliders)


def test_a_name_loses_its_room_only_when_something_is_left(ready) -> None:
    assert ready.short_name("Living Room Ceiling", "Living Room") == "Ceiling"
    assert ready.short_name("living room lamp", "Living Room") == "Lamp"
    assert ready.short_name("Living Room", "Living Room") == "Living Room"
    assert ready.short_name("Living Roomba", "Living Room") == "Living Roomba"
    assert ready.short_name("Lamp", "") == "Lamp"


def test_a_rooms_icon_comes_from_its_name(ready) -> None:
    for room, icon in (
        ("Master Bedroom", "bed.double.fill"), ("Upstairs Bathroom", "shower.fill"),
        ("Downstairs Hall", "figure.stairs"), ("Big Room", None), ("", None),
    ):
        assert ready.room_icon(room) == icon


# ── music ────────────────────────────────────────────────────────────────


def test_the_speakers_are_music_assistants_or_those_that_group(ready) -> None:
    rows, states = _home()
    ids = lambda: [row["id"] for row in ready.speaker_rows(rows, states)]
    assert ids() == ["media_player.kitchen", "media_player.lr"]
    for row in rows:
        if row["platform"] == "music_assistant":
            row["platform"] = "sonos"
    assert ids() == ["media_player.kitchen", "media_player.lr"]
    for entity_id in ("media_player.kitchen", "media_player.lr"):
        states[entity_id]["attributes"]["supported_features"] = 4
    assert ids() == ["media_player.kitchen", "media_player.lr_cast", "media_player.lr"] or set(ids()) == {
        "media_player.kitchen", "media_player.lr_cast", "media_player.lr",
    }


def test_a_music_page_has_the_player_the_volume_the_speakers_and_search(ready) -> None:
    rows, states = _home()
    speakers = ready.speaker_rows(rows, states)
    page = ready.new_music_page("p", "Music", speakers, set(states), _ids())
    assert not _overlaps(page)
    hubs = [tile for tile in page["items"] if tile["entityId"].startswith("music_hub.")]
    assert [tile["tileControl"] for tile in hubs] == ["player", "slider", "favorites", "search"]
    assert len({tile["entityId"] for tile in hubs}) == 4
    assert all(tile["musicHubSpeakerIds"] == ["media_player.kitchen", "media_player.lr"] for tile in hubs)
    assert [tile["entityId"] for tile in page["items"] if tile.get("tileControl") == "speaker"] == [
        "media_player.kitchen", "media_player.lr",
    ]
    for count in range(1, 15):
        many = [_row(f"media_player.s{n:02}", f"S{n:02}") for n in range(count)]
        made = ready.new_music_page("p", "Music", many, set(), _ids())
        assert not _overlaps(made), count
        own = [t for t in made["items"] if t.get("tileControl") == "speaker"]
        assert len(own) == (0 if count == 1 else min(count, ready.MAX_SPEAKERS))


# ── the fixture the panel reads ──────────────────────────────────────────


def test_the_fixture_is_what_this_code_makes(ready) -> None:
    rows, states = _home()
    make = _ids()
    given = {
        "states": states,
        "room": ready.new_room_page(make(), "Living Room", "Living Room", ready.room_rows(ROOM, rows, states), states, make),
        "music": ready.new_music_page(make(), "Music", ready.speaker_rows(rows, states), set(states), make),
    }
    names = {row["id"]: row for row in rows}
    for entity_id, state in given["states"].items():
        state["attributes"]["friendly_name"] = names[entity_id]["name"]
        if names[entity_id]["device_class"] is not None:
            state["attributes"]["device_class"] = names[entity_id]["device_class"]
    text = json.dumps(given, indent=2, sort_keys=True, ensure_ascii=False) + "\n"
    if os.environ.get("WA_UPDATE_FIXTURES") == "1":
        _FIXTURE.parent.mkdir(exist_ok=True)
        _FIXTURE.write_text(text)
    assert json.loads(_FIXTURE.read_text()) == json.loads(text)


# ── the ops ──────────────────────────────────────────────────────────────

_NAMES = (
    "_caller_is_iphone",
    *base.PLATFORM_HELPERS,
    "_watch_config_refusal",
    "_held_page",
    "_ready_page_refusal",
    "_op_ready_page_choices",
    "_op_ready_page_add",
)


@pytest.fixture
def ops(monkeypatch, tmp_path):
    import uuid

    monkeypatch.setattr(base, "_NAMES", _NAMES)
    env_fixture = base.env.__wrapped__ if hasattr(base.env, "__wrapped__") else base.env._get_wrapped_function()
    made = env_fixture(tmp_path)
    env = next(made)
    base._load("starter_page")
    base._load("live_tiles")
    ready = base._load("ready_page")
    rows, states = _home()
    monkeypatch.setattr(ready, "_home", lambda _hass: (rows, states))

    def build(_hass, kind, page_id, new_id, *, name=None, area_id=None, entity_ids=None, device_kind="iphone", live=False, newer=False, looks=False, subjects=False, hourly=()):
        env.hourly = hourly
        env.built.append((kind, live, newer, looks, subjects))
        if kind == "security":
            if not live:
                raise ready.ReadyPageError("app_too_old", "This page needs a newer HouseLit")
            return {"id": page_id, "name": name or "Security", "items": []}
        if kind == "room" and area_id != ROOM:
            raise ready.ReadyPageError("unknown_room", "no such room")
        if kind == "room":
            return ready.new_room_page(page_id, name or "Living Room", "Living Room", ready.room_rows(ROOM, rows, states), states, new_id)
        speakers = [row for row in rows if row["id"] in (entity_ids or [])]
        if not speakers:
            raise ready.ReadyPageError("empty", "Pick at least one speaker")
        return ready.new_music_page(page_id, name or "Music", speakers, set(states), new_id)

    async def choices(_hass, newer, looks=None, subjects=None):
        env.newer, env.looks, env.subjects = newer, looks, subjects
        return {"rooms": [{"id": ROOM, "name": "Living Room", "count": 11}], "speakers": []}

    async def hourly(_hass, kind):
        return frozenset({f"sensor.{kind}"})

    env.built = []
    env.ops.update(
        uuid=uuid,
        device_draws_live=ready.device_draws_live,
        device_draws_looks=ready.device_draws_looks,
        device_draws_subjects=ready.device_draws_subjects,
        ReadyPageError=ready.ReadyPageError,
        build_ready_page=build,
        async_ready_choices=choices,
        async_hourly=hourly,
        _READY_PAGE_STATUS={
            "invalid": 400, "not_an_iphone": 403, "unknown_room": 409, "empty": 409,
            "no_pages_record": 409, "unavailable": 503, "app_too_old": 409,
        },
    )
    yield env
    made.close()


def _ask(env, name: str, payload: dict[str, Any], watch_id: str = base.IPHONE):
    ctx = base._Ctx(env.domain, watch_id, payload)
    ctx.hass = types.SimpleNamespace()
    return asyncio.run(env.ops[name](ctx))


def test_an_iphone_puts_a_room_on_its_own_pages(ops) -> None:
    page_id = "7B1E0C2A-5D3F-4A8B-9C6D-000000000001"
    reply = _ask(ops, "_op_ready_page_add", {"kind": "room", "area_id": ROOM, "page_id": page_id.lower()})
    assert reply.status == 200
    assert reply.body["page_id"] == page_id
    assert reply.body["already"] is False
    assert reply.body["revision"] == base.record(ops).revision
    assert base.listed(ops)[-1]["name"] == "Living Room"
    assert len(base.listed(ops, base.WATCH)) == 1
    assert ops.hourly == {"sensor.room"}
    # Asked again for a reply that was lost: one page, not two.
    again = _ask(ops, "_op_ready_page_add", {"kind": "room", "area_id": ROOM, "page_id": page_id})
    assert again.body["already"] is True
    assert len(base.listed(ops)) == 2


def test_a_refusal_changes_nothing(ops) -> None:
    before = base.record(ops).revision
    for payload, status, code in (
        ({"kind": "room", "area_id": "nowhere"}, 409, "unknown_room"),
        ({"kind": "music", "entity_ids": []}, 409, "empty"),
        ({"kind": "room", "area_id": ROOM, "page_id": "x"}, 400, "invalid"),
    ):
        reply = _ask(ops, "_op_ready_page_add", payload)
        assert (reply.status, reply.body["error"]) == (status, code)
    assert _ask(ops, "_op_ready_page_add", {"kind": "music"}, base.WATCH).status == 403
    assert _ask(ops, "_op_ready_page_choices", {}, base.WATCH).status == 403
    assert _ask(ops, "_op_ready_page_add", {"kind": "room", "area_id": ROOM}, base.BARE_IPHONE).body["error"] == "no_pages_record"
    assert base.record(ops).revision == before


def test_the_choices_are_answered(ops) -> None:
    reply = _ask(ops, "_op_ready_page_choices", {})
    assert reply.body["ok"] is True
    assert reply.body["rooms"][0]["count"] == 11


def test_an_iphones_live_tiles_are_told_by_the_app_or_by_its_stored_version(ops) -> None:
    entry = ops.domain.widget_secret_store.get(base.IPHONE)
    for version, build, said, live, newer, looks, subjects in (
        ("3.2.4", "9", None, False, False, False, False), ("3.3.0", "5", None, False, False, False, False),
        ("3.3.0", "6", None, True, True, False, False), ("3.3.0", "6", False, False, True, False, False),
        ("3.3.0", "9", None, True, True, True, False), ("3.3.0", "10", None, True, True, True, True),
        ("3.3.1", "1", None, True, True, True, True),
        # One that says so may be from before the newer pages.
        ("3.3.0", "5", True, True, False, False, False), (None, None, True, True, False, False, False),
    ):
        entry.app_version, entry.app_build = version, build
        ops.built.clear()
        ask = {"kind": "security"} if said is None else {"kind": "security", "live": said}
        reply = _ask(ops, "_op_ready_page_add", ask)
        assert ops.built == [("security", live, newer, looks, subjects)]
        assert _ask(ops, "_op_ready_page_choices", {}).status == 200 and (ops.newer, ops.looks, ops.subjects) == (newer, looks, subjects)
        assert (reply.status, reply.body.get("error")) == ((200, None) if live else (409, "app_too_old"))


def test_the_ops_and_the_capability_are_listed() -> None:
    views = base._VIEWS.read_text()
    assert '"ready_page_choices": _op_ready_page_choices,' in views
    assert '"ready_page_add": _op_ready_page_add,' in views
    init = (base._PKG_DIR / "__init__.py").read_text()
    assert "register_capability(READY_PAGES_CAPABILITY)" in init
    assert "register_capability(LIVE_PAGES_CAPABILITY)" in init
    assert '"app_too_old": 409,' in views
    # A page is for one kind of device: what an app asks before it says so.
    assert "register_capability(PAGE_KINDS_CAPABILITY)" in init
    assert 'PAGE_KINDS_CAPABILITY = "page_kinds"' in (base._PKG_DIR / "const.py").read_text()


def test_the_panels_commands_are_registered_for_administrators() -> None:
    source = (base._PKG_DIR / "watch_config_ws.py").read_text()
    for name in ("ws_ready_page_choices", "ws_ready_page_build"):
        assert f"websocket_api.async_register_command(hass, {name})" in source
        before = source.split(f"def {name}(")[0].rsplit("\n\n\n", 1)[1]
        assert before.startswith("@websocket_api.require_admin")
