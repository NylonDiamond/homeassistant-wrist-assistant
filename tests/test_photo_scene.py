"""A photo you can control: what a scene is, its store and its pictures
(``photo_scene.py``), and the lamps one at a time (``photo_lamps.py``)."""

from __future__ import annotations

import asyncio
import base64
import contextlib
import importlib.util
import os
import sys
import types
from pathlib import Path

import pytest
from test_http_actions_store import FakeStore

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_photo_scene_test_pkg"
ROOM = "11111111-2222-4333-8444-555555555555"
SPOT = "AAAAAAAA-0000-4000-8000-00000000000"


def jpeg(width: int, height: int, more: bytes = b"") -> bytes:
    """A JPEG as far as anything here reads one: its start and its frame."""
    frame = bytes([0xFF, 0xC0, 0, 11, 8]) + height.to_bytes(2, "big") + width.to_bytes(2, "big") + bytes([1, 1, 0x11, 0])
    return b"\xff\xd8\xff\xe0\x00\x02" + frame + b"\xff\xd9" + more


def b64(data: bytes) -> str:
    return base64.b64encode(data).decode()


@contextlib.contextmanager
def loaded():
    saved = dict(sys.modules)
    FakeStore.files, FakeStore.writes, FakeStore.removed = {}, [], []
    FakeStore.unreadable, FakeStore.deferred, FakeStore.pending = set(), False, {}

    def stub(name: str, **attrs) -> None:
        module = types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)
        sys.modules[name] = module

    def load(name: str):
        spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _PKG_DIR / f"{name}.py")
        module = importlib.util.module_from_spec(spec)
        sys.modules[f"{_PKG}.{name}"] = module
        spec.loader.exec_module(module)
        return module

    try:
        stub("homeassistant")
        stub("homeassistant.helpers")
        stub("homeassistant.helpers.storage", Store=FakeStore)
        stub("homeassistant.core", callback=lambda f: f, Context=lambda **kw: types.SimpleNamespace(**kw))
        stub("homeassistant.helpers.event", async_track_state_change_event=lambda hass, ids, run: hass.follow(ids, run))
        pkg = types.ModuleType(_PKG)
        pkg.__path__ = [str(_PKG_DIR)]
        sys.modules[_PKG] = pkg
        yield types.SimpleNamespace(scene=load("photo_scene"), lamps=load("photo_lamps"))
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


@pytest.fixture
def mods():
    with loaded() as held:
        yield held


class Hass:
    """States in memory, and lamps that do what they are told."""

    def __init__(self, folder: Path) -> None:
        self.folder = folder
        self.config = types.SimpleNamespace(path=lambda *parts: str(folder.joinpath(*parts)))
        self.held: dict[str, types.SimpleNamespace] = {}
        self.states = types.SimpleNamespace(get=self.held.get)
        self.services = types.SimpleNamespace(async_call=self.call)
        self.calls: list[tuple[str, str, dict]] = []
        self.followers: list = []
        self.dead: set[str] = set()
        self.last: dict[str, dict] = {}

    async def async_add_executor_job(self, run, *args):
        return run(*args)

    def async_create_task(self, job, name=None):
        return asyncio.ensure_future(job)

    async_create_background_task = async_create_task

    def follow(self, _ids, run):
        self.followers.append(run)
        return lambda: self.followers.remove(run)

    def set(self, entity_id: str, state: str, **attributes) -> None:
        old = self.held.get(entity_id)
        kept = {key: value for key, value in (old.attributes if old else {}).items() if key in ("supported_color_modes", "friendly_name", "entity_id")}
        self.held[entity_id] = types.SimpleNamespace(entity_id=entity_id, state=state, attributes={**kept, **attributes})
        for run in list(self.followers):
            run(None)

    async def call(self, domain, service, data, blocking=False, context=None):
        data = dict(data)
        entity_id = data.pop("entity_id")
        self.calls.append((entity_id, service, data))
        if entity_id in self.dead:
            raise RuntimeError("no answer")
        if service == "turn_off":
            self.set(entity_id, "off")
            return
        before = self.held[entity_id].attributes
        level = {**self.last.get(entity_id, {}), **{key: value for key, value in before.items() if key in ("brightness", "color_temp_kelvin", "color_mode")}}
        if "brightness" in data:
            level["brightness"] = data["brightness"]
        if "color_temp_kelvin" in data:
            level.update(color_temp_kelvin=data["color_temp_kelvin"], color_mode="color_temp")
        self.last[entity_id] = level
        self.set(entity_id, "on", **level)


def scene(**more) -> dict:
    return {"v": 1, "id": ROOM, "name": "Bedroom", "kind": "room", "size": [1200, 800], "spots": [], **more}


def spot(at: int, **more) -> dict:
    return {"id": f"{SPOT}{at}", "x": 0.2, "y": 0.5, "w": 0.1, "h": 0.2, "entity": "light.left", **more}


def run(job):
    return asyncio.run(job)


# ── what a scene is ───────────────────────────────────────────────────


def test_a_scene_is_kept_as_it_was_sent_with_keys_of_a_newer_app(mods) -> None:
    sent = scene(lit="a" * 32, spots=[spot(1, light={"picture": "b" * 32, "gain": 2.5, "color": [1, 0.8, 0.5]}, glow="soft")], frame=3)
    kept = mods.scene.check_scene(sent)
    assert kept == sent
    assert mods.scene.pictures_of(kept) == {"a" * 32, "b" * 32}


@pytest.mark.parametrize(
    "wrong",
    [
        {"name": " "}, {"kind": "garden"}, {"size": [1200]}, {"size": [4000, 800]}, {"lit": "../../etc"}, {"lit": None},
        {"spots": [spot(1, x=1.2)]}, {"spots": [spot(1, w=0)]}, {"spots": [spot(1, entity="nothing")]},
        {"spots": [spot(1), spot(1)]}, {"spots": [spot(1, entity=None)]}, {"spots": [spot(1, x=float("nan"))]},
        {"spots": [spot(1, light={"picture": "b" * 32, "gain": 0})]}, {"id": "bedroom"},
    ],
)
def test_a_scene_no_device_could_draw_is_refused(mods, wrong) -> None:
    with pytest.raises(mods.scene.PhotoSceneError) as refused:
        mods.scene.check_scene({**scene(lit="a" * 32), **wrong})
    assert refused.value.code == "invalid"


def test_a_picture_is_a_jpeg_of_the_size_it_says(mods) -> None:
    assert mods.scene.check_picture(jpeg(2048, 1365), False) == (2048, 1365)
    for data, is_light, code in (
        (jpeg(2049, 100), False, "invalid"), (jpeg(600, 400), True, "invalid"), (b"\x89PNG\r\n\x1a\n", False, "invalid"),
        (jpeg(500, 400, b"0" * 300_000), True, "too_large"),
    ):
        with pytest.raises(mods.scene.PhotoSceneError) as refused:
            mods.scene.check_picture(data, is_light)
        assert refused.value.code == code


def test_a_tile_has_the_shape_of_its_picture(mods) -> None:
    assert mods.scene.tile_rows([1200, 800], 12) == 8
    assert mods.scene.tile_rows([1200, 100], 12) == 4
    assert mods.scene.tile_rows([500, 2000], 12) == 16
    tile = mods.scene.new_tile(scene(), SPOT + "9", "watch", 4, [0.5, 0.25, 0.25, 0.5])
    assert (tile["entityId"], tile["gridRow"], tile["colSpan"], tile["photoCrop"]) == (f"photo_scene.{ROOM}", 4, 12, [0.5, 0.25, 0.25, 0.5])
    assert mods.scene.next_row({"items": [{"gridRow": 2, "rowSpan": 3}, {"gridRow": 0, "rowSpan": 1}]}) == 5


# ── the store ─────────────────────────────────────────────────────────


async def filled(mods, tmp_path, now=lambda: 1_000.0):
    hass = Hass(tmp_path)
    store = mods.scene.PhotoScenes(hass, now)
    await store.async_load()
    lit = await store.async_put_picture(ROOM, b64(jpeg(1200, 800)), False, "jesse")
    return hass, store, lit


def test_a_scene_is_saved_with_its_pictures_and_read_again_after_a_restart(mods, tmp_path) -> None:
    async def go():
        hass, store, lit = await filled(mods, tmp_path)
        row = await store.async_put(scene(lit=lit), 0, "jesse")
        assert row["rev"] == 1
        again = mods.scene.PhotoScenes(hass)
        await again.async_load()
        assert again.row(ROOM.lower())["scene"]["lit"] == lit
        assert await again.async_read(ROOM, lit) == jpeg(1200, 800)

    run(go())


def test_the_pictures_do_not_lie_where_the_store_writes_its_file(mods) -> None:
    assert mods.scene.FOLDER != mods.scene.STORE_KEY


def test_two_devices_that_save_at_once_do_not_undo_each_other(mods, tmp_path) -> None:
    async def go():
        _, store, lit = await filled(mods, tmp_path)
        await store.async_put(scene(lit=lit), 0, "jesse")
        # Sent twice because its answer got lost: one save.
        assert (await store.async_put(scene(lit=lit), 0, "jesse"))["rev"] == 1
        await store.async_put(scene(lit=lit, spots=[spot(1)]), 1, "jesse")
        with pytest.raises(mods.scene.PhotoSceneError) as refused:
            await store.async_put(scene(lit=lit, name="Mine"), 1, "jesse")
        assert (refused.value.code, refused.value.more) == ("conflict", {"rev": 2})
        assert len(store.row(ROOM)["scene"]["spots"]) == 1

    run(go())


def test_only_who_made_it_changes_it(mods, tmp_path) -> None:
    async def go():
        _, store, lit = await filled(mods, tmp_path)
        await store.async_put(scene(lit=lit), 0, "jesse")
        for job in (
            store.async_put(scene(lit=lit, name="Other"), 1, "chen"), store.async_remove(ROOM, "chen"),
            store.async_put_picture(ROOM, b64(jpeg(100, 100)), False, "chen"),
        ):
            with pytest.raises(mods.scene.PhotoSceneError) as refused:
                await job
            assert refused.value.code == "not_yours"
        await store.async_remove(ROOM, "jesse")
        await store.async_remove(ROOM, "jesse")
        assert store.rows() == [] and not (tmp_path / ".storage" / mods.scene.FOLDER / ROOM).exists()

    run(go())


def test_the_photos_of_a_removed_user_go_and_a_device_that_gets_a_user_keeps_its_own(mods, tmp_path) -> None:
    async def go():
        _, store, lit = await filled(mods, tmp_path)
        await store.async_put(scene(lit=lit), 0, "jesse")
        other, third = ROOM.replace("1", "2"), ROOM.replace("1", "3")
        for one, owner in ((other, "device:phone"), (third, "device:tablet")):
            await store.async_put_picture(one, b64(jpeg(1200, 800)), False, owner)
            await store.async_put(scene(id=one, lit=lit), 0, owner)
        await store.async_drop_person("jesse")
        with pytest.raises(mods.scene.PhotoSceneError):
            store.row(ROOM)
        assert not (tmp_path / ".storage" / mods.scene.FOLDER / ROOM).exists()
        await store.async_sync_owners({"phone": "ann", "laptop": "bob"}.get)
        assert store.row(other)["owner"] == "ann" and store.row(third)["owner"] == "device:tablet"
        again = mods.scene.PhotoScenes(Hass(tmp_path))
        await again.async_load()
        assert again.row(other)["owner"] == "ann"

    run(go())


def test_a_scene_whose_picture_did_not_arrive_or_whose_lamp_one_may_not_read_is_refused(mods, tmp_path) -> None:
    async def go():
        _, store, lit = await filled(mods, tmp_path)
        with pytest.raises(mods.scene.PhotoSceneError) as refused:
            await store.async_put(scene(lit=lit, dark="c" * 32), 0, "jesse")
        assert (refused.value.code, refused.value.more) == ("no_picture", {"pictures": ["c" * 32]})
        with pytest.raises(mods.scene.PhotoSceneError) as refused:
            await store.async_put(scene(lit=lit, spots=[spot(1)]), 0, "jesse", lambda _one: False)
        assert refused.value.code == "not_permitted"

    run(go())


def test_a_picture_that_was_dropped_stays_a_day_for_undo(mods, tmp_path) -> None:
    async def go():
        now = [10_000.0]
        _, store, lit = await filled(mods, tmp_path, lambda: now[0])
        other = await store.async_put_picture(ROOM, b64(jpeg(1200, 801)), False, "jesse")
        folder = tmp_path / ".storage" / mods.scene.FOLDER / ROOM
        for file in folder.iterdir():
            os.utime(file, (0, 0))
        await store.async_put(scene(lit=lit), 0, "jesse")
        await store.async_put_picture(ROOM, b64(jpeg(1200, 801)), False, "jesse")
        await store.async_put(scene(lit=other), 1, "jesse")
        # Undo names the first one again.
        await store.async_put(scene(lit=lit), 2, "jesse")
        now[0] += 2 * 24 * 3600
        for file in folder.iterdir():
            if file.stem == other:
                os.utime(file, (10_000, 10_000))
        await store.async_put(scene(lit=lit, name="New"), 3, "jesse")
        assert [file.stem for file in folder.iterdir()] == [lit]

    run(go())


def test_a_renamed_lamp_is_followed_by_its_id_and_a_namesake_is_not(mods, tmp_path) -> None:
    async def go():
        _, store, lit = await filled(mods, tmp_path)
        spots = [spot(1, name="Lamp"), spot(2, entity="light.left_2", name="Lamp"),
                 spot(3, entity=None, action={"type": "toggleEntity", "entityId": "light.left"})]
        await store.async_put(scene(lit=lit, spots=spots), 0, "jesse")
        await store.async_rename_entity("light.left", "light.bed")
        row = store.row(ROOM)
        assert row["rev"] == 2
        assert [one.get("entity") for one in row["scene"]["spots"]] == ["light.bed", "light.left_2", None]
        assert row["scene"]["spots"][2]["action"]["entityId"] == "light.bed"

    run(go())


def test_a_list_that_got_lost_takes_no_picture_with_it(mods, tmp_path) -> None:
    async def go():
        now = [10_000.0]
        hass, store, lit = await filled(mods, tmp_path, lambda: now[0])
        await store.async_put(scene(lit=lit), 0, "jesse")
        folder = tmp_path / ".storage" / mods.scene.FOLDER / ROOM
        os.utime(folder, (0, 0))
        # Home Assistant puts a broken file aside and says there is none.
        good = FakeStore.files.pop(mods.scene.STORE_KEY)
        lost = mods.scene.PhotoScenes(hass, lambda: now[0])
        for _ in range(2):
            await lost.async_load()
            assert (folder / f"{lit}.jpg").exists()
            for job in (lost.async_remove(ROOM, "jesse"), lost.async_put(scene(lit=lit), 1, "jesse")):
                with pytest.raises(mods.scene.PhotoSceneError) as refused:
                    await job
                assert refused.value.code == "unavailable"
            with pytest.raises(mods.scene.PhotoSceneError) as refused:
                lost.row(ROOM)
            assert refused.value.code == "unavailable"
            # A new one can be made, and the list is no less lost after it.
            other = ROOM.replace("1", "2")
            await lost.async_put_picture(other, b64(jpeg(1200, 800)), False, "jesse")
            await lost.async_put(scene(id=other, lit=lit), 0, "jesse")
            lost = mods.scene.PhotoScenes(hass, lambda: now[0])
        # A backup brings it back.
        FakeStore.files[mods.scene.STORE_KEY] = good
        again = mods.scene.PhotoScenes(hass, lambda: now[0])
        await again.async_load()
        assert await again.async_read(again.row(ROOM)["scene"]["id"], lit) == jpeg(1200, 800)

    run(go())


def test_a_photo_that_was_never_saved_is_no_lost_list(mods, tmp_path) -> None:
    async def go():
        hass, _, _ = await filled(mods, tmp_path, lambda: 10_000.0)
        folder = tmp_path / ".storage" / mods.scene.FOLDER / ROOM
        os.utime(folder, (0, 0))
        again = mods.scene.PhotoScenes(hass, lambda: 200_000.0)
        await again.async_load()
        assert not folder.exists()
        with pytest.raises(mods.scene.PhotoSceneError) as refused:
            again.row(ROOM)
        assert refused.value.code == "not_found"

    run(go())


def test_a_photo_somebody_else_shows_stays_and_is_nobodys(mods, tmp_path) -> None:
    async def go():
        hass, store, lit = await filled(mods, tmp_path)
        await store.async_put(scene(lit=lit), 0, "jesse")
        await store.async_drop_person("jesse", lambda one: one == ROOM)
        again = mods.scene.PhotoScenes(hass)
        await again.async_load()
        for one in (store, again):
            assert one.row(ROOM)["owner"] == mods.scene.NOBODY
        for person in ("jesse", "chen", "device:phone"):
            with pytest.raises(mods.scene.PhotoSceneError) as refused:
                await again.async_remove(ROOM, person)
            assert refused.value.code == "not_yours"
        # As the panel does it, for an administrator.
        await again.async_remove(ROOM, again.row(ROOM)["owner"])
        assert again.rows() == []

    run(go())


def test_a_full_folder_makes_room_for_a_new_picture(mods, tmp_path) -> None:
    async def go():
        now = [10_000.0]
        _, store, lit = await filled(mods, tmp_path, lambda: now[0])
        await store.async_put(scene(lit=lit), 0, "jesse")
        mods.scene.MAX_PICTURES = 5
        folder = tmp_path / ".storage" / mods.scene.FOLDER / ROOM
        for at in range(4):
            await store.async_put_picture(ROOM, b64(jpeg(1000, 100 + at)), False, "jesse")
        for file in folder.iterdir():
            os.utime(file, (now[0], now[0]))
        with pytest.raises(mods.scene.PhotoSceneError) as refused:
            await store.async_put_picture(ROOM, b64(jpeg(1000, 200)), False, "jesse")
        assert refused.value.code == "full"
        now[0] += 2 * 24 * 3600
        new = await store.async_put_picture(ROOM, b64(jpeg(1000, 200)), False, "jesse")
        assert {file.stem for file in folder.iterdir()} == {lit, new}

    run(go())


def test_a_file_that_cannot_be_read_is_left_alone(mods, tmp_path) -> None:
    async def go():
        hass = Hass(tmp_path)
        FakeStore.files[mods.scene.STORE_KEY] = {"scenes": {ROOM: {"owner": "jesse", "rev": 1, "scene": {"id": ROOM}}}}
        store = mods.scene.PhotoScenes(hass)
        await store.async_load()
        with pytest.raises(mods.scene.PhotoSceneError) as refused:
            await store.async_put(scene(lit="a" * 32), 0, "jesse")
        assert refused.value.code == "unavailable"
        assert FakeStore.files[mods.scene.STORE_KEY]["scenes"][ROOM]["rev"] == 1

    run(go())


# ── the lamps one at a time ───────────────────────────────────────────


def bedroom(tmp_path) -> Hass:
    hass = Hass(tmp_path)
    for one in ("light.left", "light.right", "light.hall"):
        hass.set(one, "off", supported_color_modes=["color_temp"], friendly_name="Lamp")
    hass.set("light.left", "on", brightness=102, color_temp_kelvin=4000, color_mode="color_temp")
    hass.last["light.right"] = {"brightness": 30, "color_temp_kelvin": 3000, "color_mode": "color_temp"}
    hass.set("switch.plug", "on")
    hass.calls.clear()
    return hass


PICKED = ["light.left", "light.right", "switch.plug"]


def quick(mods) -> None:
    for name in ("OFF_S", "ON_S", "LEVEL_S"):
        setattr(mods.lamps, name, 0.05)


def test_the_lamps_go_one_at_a_time_and_then_back_to_how_they_were(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        lamps = mods.lamps.PhotoLamps(hass)
        quick(mods)
        assert await lamps.start("phone", "u1", PICKED, None, lambda _one: True) == {"lamps": PICKED, "away": []}
        assert all(hass.held[one].state == "off" for one in PICKED)
        reply = await lamps.only("phone", ["light.right"], None)
        assert reply["on"] == ["light.right"]
        assert hass.held["light.right"].attributes["brightness"] == 255
        await lamps.only("phone", ["light.left"], None)
        # It was off: the level it comes on with is what it was too.
        assert hass.last["light.right"]["brightness"] == 30
        assert hass.last["light.right"]["color_temp_kelvin"] == 3000
        assert await lamps.stop("phone", None) == {"back": 3, "failed": []}
        left = hass.held["light.left"]
        assert (left.state, left.attributes["brightness"], left.attributes["color_temp_kelvin"]) == ("on", 102, 4000)
        assert hass.held["light.right"].state == "off" and hass.held["switch.plug"].state == "on"
        assert not any(call[0] == "light.hall" for call in hass.calls)
        assert FakeStore.files[mods.lamps.STORE_KEY] == {}

    run(go())


def test_a_phone_that_dies_gives_the_lamps_back(mods, tmp_path) -> None:
    async def go():
        hass, now = bedroom(tmp_path), [100.0]
        quick(mods)
        mods.lamps.SILENCE_S = 0.2
        lamps = mods.lamps.PhotoLamps(hass, lambda: now[0])
        await lamps.start("phone", "u1", PICKED, None, lambda _one: True)
        await asyncio.sleep(0.3)
        assert hass.held["light.left"].state == "off"
        now[0] += 1
        await asyncio.sleep(0.5)
        assert hass.held["light.left"].state == "on" and hass.held["switch.plug"].state == "on"
        with pytest.raises(mods.scene.PhotoSceneError) as refused:
            lamps.here("phone")
        assert refused.value.code == "no_start"
        # Its Stop, late, is no mistake.
        assert await lamps.stop("phone", None) == {"back": 0, "failed": []}

    run(go())


def test_home_assistant_that_restarts_in_between_puts_them_back(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        await mods.lamps.PhotoLamps(hass).start("phone", "u1", PICKED, None, lambda _one: True)
        again = mods.lamps.PhotoLamps(hass)
        await again.async_load()
        await again.async_started()
        assert hass.held["light.left"].attributes["brightness"] == 102 and hass.held["light.right"].state == "off"
        # Long after, somebody has put the room right by hand.
        await mods.lamps.PhotoLamps(hass).start("phone", "u1", PICKED, None, lambda _one: True)
        late = mods.lamps.PhotoLamps(hass, lambda: __import__("time").time() + 7200)
        await late.async_load()
        await late.async_started()
        assert hass.held["light.left"].state == "off"

    run(go())


def test_a_second_start_keeps_how_the_lamps_first_were(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", PICKED, None, lambda _one: True)
        # The app died and was opened again, with one lamp less.
        await lamps.start("phone", "u1", ["light.left"], None, lambda _one: True)
        assert hass.held["switch.plug"].state == "on"
        with pytest.raises(mods.scene.PhotoSceneError) as refused:
            await lamps.start("other", "u2", ["light.hall"], None, lambda _one: True)
        assert refused.value.code == "busy"
        await lamps.stop("phone", None)
        assert hass.held["light.left"].attributes["brightness"] == 102

    run(go())


def test_a_lamp_that_does_not_answer_is_asked_again(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        mods.lamps.AGAIN_S = (0.05, 0.05, 0.05)
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", PICKED, None, lambda _one: True)
        hass.dead = {"light.left"}
        assert await lamps.stop("phone", None) == {"back": 2, "failed": ["Lamp"]}
        hass.dead = set()
        await asyncio.sleep(0.4)
        assert hass.held["light.left"].state == "on"
        assert FakeStore.files[mods.lamps.STORE_KEY] == {}

    run(go())


def slow(hass: Hass, lamp: str, seconds: float) -> None:
    """The lamp does what it is told, but comes on only so much later."""
    told = hass.call

    async def call(domain, service, data, blocking=False, context=None):
        if data["entity_id"] != lamp or service == "turn_off":
            return await told(domain, service, data)
        hass.calls.append((lamp, "told on", {}))
        asyncio.get_running_loop().call_later(seconds, lambda: hass.set(lamp, "on", brightness=255))

    hass.services.async_call = call


def test_a_lamp_that_comes_on_after_the_stop_goes_off_again(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        mods.lamps.LATE_AGAIN_S = 0.3
        slow(hass, "light.right", 0.4)
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", PICKED, None, lambda _one: True)
        assert (await lamps.only("phone", ["light.right"], None))["on"] == []
        hass.calls.clear()
        # It says "off" as it did before, and is told all the same.
        assert await lamps.stop("phone", None) == {"back": 3, "failed": []}
        assert ("light.right", "turn_off", {}) in hass.calls
        assert list(FakeStore.files[mods.lamps.STORE_KEY]["was"]) == ["light.right"]
        await asyncio.sleep(1)
        assert hass.held["light.right"].state == "off"
        assert FakeStore.files[mods.lamps.STORE_KEY] == {}
        # From here on it is the person's.
        hass.set("light.right", "on", brightness=80)
        await asyncio.sleep(0.1)
        assert hass.held["light.right"].state == "on"

    run(go())


def test_a_lamp_that_never_comes_on_is_let_go_after_a_while(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        mods.lamps.LATE_S = 0.5
        slow(hass, "light.right", 3600)
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", PICKED, None, lambda _one: True)
        await lamps.only("phone", ["light.right"], None)
        await lamps.stop("phone", None)
        await asyncio.sleep(0.6)
        assert FakeStore.files[mods.lamps.STORE_KEY] == {}
        hass.set("light.right", "on", brightness=80)
        await asyncio.sleep(0.1)
        assert hass.held["light.right"].state == "on"

    run(go())


def test_a_slow_lamp_does_not_come_on_in_the_next_lamps_picture(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        slow(hass, "light.right", 3600)
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", PICKED, None, lambda _one: True)
        await lamps.only("phone", ["light.right"], None)
        hass.calls.clear()
        await lamps.only("phone", ["light.left"], None)
        assert ("light.right", "turn_off", {}) in hass.calls
        await lamps.stop("phone", None)

    run(go())


def test_a_start_right_after_a_restart_keeps_how_the_lamps_were(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        await mods.lamps.PhotoLamps(hass).start("phone", "u1", PICKED, None, lambda _one: True)
        assert hass.held["light.left"].state == "off"
        # Home Assistant comes up again: the phone is sooner than "started".
        again = mods.lamps.PhotoLamps(hass)
        await again.async_load()
        await again.start("phone", "u1", PICKED, None, lambda _one: True)
        await again.async_started()
        assert hass.held["light.left"].state == "off"
        await again.stop("phone", None)
        assert hass.held["light.left"].attributes["brightness"] == 102
        assert hass.held["switch.plug"].state == "on" and hass.held["light.right"].state == "off"

    run(go())


def test_what_is_no_lamp_or_not_ticked_is_never_touched(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        lamps = mods.lamps.PhotoLamps(hass)
        for ids in (["lock.front"], ["switch.plug"], []):
            with pytest.raises(mods.scene.PhotoSceneError):
                await lamps.start("phone", "u1", ids, None, lambda one: one != "switch.plug")
        hass.set("light.gone", "unavailable")
        assert await lamps.start("phone", "u1", ["light.left", "light.gone"], None, lambda _one: True) == {"lamps": ["light.left"], "away": ["light.gone"]}
        with pytest.raises(mods.scene.PhotoSceneError):
            await lamps.only("phone", ["light.hall"], None)
        await lamps.stop("phone", None)
        assert {call[0] for call in hass.calls} == {"light.left"}

    run(go())


def test_a_group_goes_back_lamp_by_lamp(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        both = {"entity_id": ["light.left", "light.right"], "friendly_name": "Both"}
        hass.held["light.both"] = types.SimpleNamespace(entity_id="light.both", state="on", attributes=both)
        hass.calls.clear()
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", ["light.both"], None, lambda _one: True)
        await lamps.only("phone", ["light.both"], None)
        await lamps.stop("phone", None)
        assert hass.held["light.left"].attributes["brightness"] == 102 and hass.held["light.right"].state == "off"

    run(go())


def counted(hass: Hass) -> None:
    hass.calls.clear()
    FakeStore.writes.clear()


def test_lamps_that_are_rightly_back_on_are_not_called_again(mods, tmp_path) -> None:
    """After a restart every lamp may still come on late. One that was on and is
    so again is no late one: it kept the wait from waiting."""
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        await mods.lamps.PhotoLamps(hass).start("phone", "u1", PICKED, None, lambda _one: True)
        mods.lamps.LATE_AGAIN_S = 0.3
        mods.lamps.LATE_S = 0.6
        again = mods.lamps.PhotoLamps(hass)
        await again.async_load()
        counted(hass)
        await again.async_started()
        calls, saves = len(hass.calls), len(FakeStore.writes)
        assert hass.held["light.left"].state == hass.held["switch.plug"].state == "on"
        await asyncio.sleep(0.15)
        assert (len(hass.calls), len(FakeStore.writes)) == (calls, saves)
        await asyncio.sleep(0.9)
        # One more save, when nothing is owed.
        assert calls <= 6 and saves <= 3 and len(hass.calls) == calls and len(FakeStore.writes) <= saves + 1
        assert FakeStore.files[mods.lamps.STORE_KEY] == {}

    run(go())


def test_a_late_bright_lamp_that_was_on_gets_its_level_back_once(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        mods.lamps.LATE_S = 1.0
        mods.lamps.LATE_AGAIN_S = 0.6
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", PICKED, None, lambda _one: True)
        lamps._told["light.left"] = lamps._now()
        await lamps.stop("phone", None)
        assert hass.held["light.left"].attributes["brightness"] == 102
        counted(hass)
        # What it was told for its picture comes through only now.
        hass.set("light.left", "on", brightness=255, color_temp_kelvin=2700, color_mode="color_temp")
        await asyncio.sleep(0.2)
        assert hass.held["light.left"].attributes["brightness"] == 102
        assert len([call for call in hass.calls if call[0] == "light.left"]) <= 2 and len(FakeStore.writes) <= 2

    run(go())


def test_a_slow_lamp_keeps_the_level_it_comes_on_with(mods, tmp_path) -> None:
    """It says "on" later than another: it is not made bright before its own
    level was seen."""
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        mods.lamps.LATE_AGAIN_S = 0.3
        told = hass.call

        async def call(domain, service, data, blocking=False, context=None):
            if data["entity_id"] == "light.right" and service == "turn_on" and hass.held["light.right"].state == "off":
                hass.calls.append(("light.right", "told on", dict(data)))
                level = {**hass.last["light.right"], **{key: data[key] for key in ("brightness", "color_temp_kelvin") if key in data}}
                hass.last["light.right"] = level
                asyncio.get_running_loop().call_later(0.15, lambda: hass.set("light.right", "on", **level))
                return
            await told(domain, service, data)

        hass.services.async_call = call
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", PICKED, None, lambda _one: True)
        # Too slow for its picture, and it comes on as it always does.
        assert (await lamps.only("phone", ["light.right"], None))["on"] == []
        await asyncio.sleep(0.2)
        assert (hass.held["light.right"].state, hass.held["light.right"].attributes["brightness"]) == ("on", 30)
        mods.lamps.LEVEL_S = 0.3
        # Lit already, or in time: bright, and then as it was.
        for _ in range(2):
            assert (await lamps.only("phone", ["light.right"], None))["on"] == ["light.right"]
            assert hass.held["light.right"].attributes["brightness"] == 255
            await lamps.only("phone", [], None)
            assert hass.held["light.right"].state == "off"
        await lamps.stop("phone", None)
        assert hass.held["light.right"].state == "off"
        assert (hass.last["light.right"]["brightness"], hass.last["light.right"]["color_temp_kelvin"]) == (30, 3000)

    run(go())


def test_a_lamp_of_a_group_that_returns_during_the_look_goes_back_too(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        both = {"entity_id": ["light.left", "light.right"], "friendly_name": "Both"}
        hass.held["light.both"] = types.SimpleNamespace(entity_id="light.both", state="on", attributes=both)
        hass.set("light.right", "unavailable")
        hass.calls.clear()
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", ["light.both"], None, lambda _one: True)
        await lamps.only("phone", ["light.both"], None)
        # Nobody knows how it was: it is left alone.
        assert {call[0] for call in hass.calls} == {"light.left"}
        hass.set("light.right", "on", brightness=77, color_temp_kelvin=3000, color_mode="color_temp")
        await lamps.only("phone", [], None)
        assert hass.held["light.right"].state == "off"
        assert FakeStore.files[mods.lamps.STORE_KEY]["was"]["light.right"]["brightness"] == 77
        await lamps.stop("phone", None)
        assert (hass.held["light.right"].state, hass.held["light.right"].attributes["brightness"]) == ("on", 77)
        assert hass.held["light.left"].attributes["brightness"] == 102

    run(go())


def test_a_lamp_renamed_during_the_way_back_still_goes_back(mods, tmp_path) -> None:
    async def go():
        hass = bedroom(tmp_path)
        quick(mods)
        mods.lamps.AGAIN_S = (0.05, 0.05)
        lamps = mods.lamps.PhotoLamps(hass)
        await lamps.start("phone", "u1", PICKED, None, lambda _one: True)
        told, old = hass.call, "light.left"

        async def call(domain, service, data, blocking=False, context=None):
            if data["entity_id"] == old:
                # The old name is still there for a moment.
                hass.held["light.bed"] = hass.held[old]
                lamps.renamed(old, "light.bed")
                raise RuntimeError("no such lamp")
            await told(domain, service, data)

        hass.services.async_call = call
        reply = await lamps.stop("phone", None)
        assert hass.held["switch.plug"].state == "on" and hass.held["light.right"].state == "off"
        assert reply == {"back": 2, "failed": ["Lamp"]}
        await asyncio.sleep(0.3)
        assert (hass.held["light.bed"].state, hass.held["light.bed"].attributes["brightness"]) == ("on", 102)
        assert FakeStore.files[mods.lamps.STORE_KEY] == {}

    run(go())
