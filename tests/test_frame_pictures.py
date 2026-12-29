"""Tests for the photo frame's pictures (``frame_pictures.py``): that only a
file of the media folders this user was given a list of is ever opened, that
nothing of the file but the picture goes out, and the caps.
"""

from __future__ import annotations

import asyncio
import base64
import importlib
import io
import logging
import os
import sys
import threading
import time
import types
from datetime import UTC, datetime
from pathlib import Path
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest
from PIL import Image, ImageCms, PngImagePlugin

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_frame_pictures_pkg"
HOME = ZoneInfo("America/Denver")
ROOT = "media-source://media_source/local"
USERS = {
    "ann": SimpleNamespace(is_active=True), "bob": SimpleNamespace(is_active=True), "gone": SimpleNamespace(is_active=False),
}


class _Hass:
    def __init__(self, media: Path) -> None:
        self.data: dict = {}
        self.config = SimpleNamespace(media_dirs={"local": str(media)})
        self.auth = SimpleNamespace(async_get_user=self._user)

    async def _user(self, user_id):
        return USERS.get(user_id)

    def async_create_task(self, work):
        return asyncio.get_running_loop().create_task(work)

    def async_add_executor_job(self, job, *args):
        return asyncio.get_running_loop().run_in_executor(None, job, *args)


@pytest.fixture
def fp(monkeypatch):
    def stub(name: str, **held) -> types.ModuleType:
        module = types.ModuleType(name)
        module.__path__ = []
        for key, value in held.items():
            setattr(module, key, value)
        monkeypatch.setitem(sys.modules, name, module)
        return module

    async def instance(_hass):
        return "0123456789abcdef" * 2

    stub("homeassistant")
    stub("homeassistant.core", HomeAssistant=object, callback=lambda f: f)
    stub("homeassistant.helpers", instance_id=SimpleNamespace(async_get=instance))
    stub("homeassistant.util", dt=SimpleNamespace(get_default_time_zone=lambda: HOME))
    package = types.ModuleType(_PKG)
    package.__path__ = [str(_DIR)]
    monkeypatch.setitem(sys.modules, _PKG, package)
    stub(f"{_PKG}.const", DOMAIN="wrist_assistant")
    yield importlib.import_module(f"{_PKG}.frame_pictures")
    sys.modules.pop(f"{_PKG}.frame_pictures", None)


@pytest.fixture
def media(tmp_path) -> Path:
    folder = tmp_path / "media"
    folder.mkdir()
    return folder


def _photo(path: Path, size=(1600, 1200), color=(200, 30, 30), at: int | None = None, **more) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.new("RGB", size, color).save(path, **more)
    if at is not None:
        os.utime(path, (at, at))
    return path


class Frame:
    def __init__(self, fp, media: Path) -> None:
        self.fp = fp
        self.hass = _Hass(media)
        self.held = fp.frame_pictures(self.hass)

    def folders(self, by="ann"):
        return asyncio.run(self.held.async_folders(by))["folders"]

    def list(self, source=ROOT, by="ann"):
        return asyncio.run(self.held.async_list(source, by))

    def picture(self, picture_id, width=1200, by="ann", most=1200):
        reply = asyncio.run(self.held.async_picture(picture_id, width, by, most))
        return Image.open(io.BytesIO(base64.b64decode(reply["jpeg"]))), reply

    def refusal(self, work, *args, **more) -> str:
        with pytest.raises(self.fp.FrameError) as refused:
            work(*args, **more)
        return refused.value.code


@pytest.fixture
def frame(fp, media):
    return Frame(fp, media)


def test_the_folders_with_pictures_and_what_is_in_one(frame, media) -> None:
    _photo(media / "old.jpg", at=1000)
    _photo(media / "new.PNG", at=3000)
    _photo(media / "trips" / "Rome" / "a b.jpeg", at=2000)
    (media / "notes.txt").write_text("x")
    (media / "empty").mkdir()
    _photo(media / ".thumbs" / "x.jpg")
    _photo(media / ".hidden.jpg")
    (media / "none.jpg").write_bytes(b"")
    assert frame.folders() == [
        {"id": ROOT, "name": "local", "count": 3}, {"id": f"{ROOT}/trips/Rome", "name": "trips / Rome", "count": 1},
    ]
    reply = frame.list()
    # Not those of the folder inside it, and none that is empty.
    assert [(one["name"], one["at"]) for one in reply["pictures"]] == [("new", 3000), ("old", 1000)]
    assert frame.list() == reply
    [rome] = frame.list(f"{ROOT}/trips/Rome")["pictures"]
    assert rome["name"] == "a b" and frame.picture(rome["id"])[0].size == (1200, 900)
    assert not any(word in str(reply) for word in ("media", "old.jpg", str(media)))


def test_an_id_is_good_only_for_the_one_it_was_given_to(frame, fp, media) -> None:
    _photo(media / "a.jpg", at=1000)
    [ann] = frame.list()["pictures"]
    assert frame.refusal(frame.picture, ann["id"], by="bob") == "not_found"
    [bob] = frame.list(by="bob")["pictures"]
    assert bob["id"] != ann["id"] and frame.refusal(frame.picture, bob["id"]) == "not_found"
    for odd in ("a.jpg", "../a.jpg", str(media / "a.jpg"), ROOT + "/a.jpg", "", None, 5, [], {}):
        assert frame.refusal(frame.picture, odd) == "not_found"
    for nobody in ("gone", "nobody"):
        for work, *args in ((frame.folders,), (frame.list,), (frame.picture, ann["id"])):
            assert frame.refusal(work, *args, by=nobody) == "not_permitted"
    # After a restart the list has to be asked for again, and says the same id.
    again = Frame(fp, media)
    assert again.refusal(again.picture, ann["id"]) == "not_found"
    assert again.list()["pictures"][0]["id"] == ann["id"] and again.picture(ann["id"])
    # Another picture under the same name is another one.
    _photo(media / "a.jpg", color=(0, 0, 200), at=2000)
    assert frame.list()["pictures"][0]["id"] != ann["id"]


@pytest.mark.parametrize("source", [
    None, 5, "", "/etc", "image.front", "media-source://", "media-source://camera/camera.a", "media-source://media_source/", ROOT + "x" * 1000,
])
def test_a_source_that_is_no_media_folder(frame, source) -> None:
    assert frame.refusal(frame.list, source) in ("invalid", "not_found")


@pytest.mark.parametrize("way", [
    "..", "../secret", "in/../../secret", "/", "//etc", "/etc", ".", "in/.", "in//", ".hidden", "in\\..\\..", "in\0", "%2e%2e/secret", "link", "link/deep",
])
def test_no_way_leads_out_of_the_media_folders(frame, media, way) -> None:
    _photo(media.parent / "secret" / "s.jpg")
    _photo(media.parent / "secret" / "deep" / "s.jpg")
    _photo(media / ".hidden" / "s.jpg")
    _photo(media / "in" / "ok.jpg")
    (media / "link").symlink_to(media.parent / "secret")
    assert frame.refusal(frame.list, f"{ROOT}/{way}") == "not_found"
    assert [one["name"] for one in frame.folders()] == ["in"]


def test_a_link_is_followed_only_inside_the_media_folders(frame, media) -> None:
    secret = _photo(media.parent / "secret.jpg")
    _photo(media / "in" / "ok.jpg", at=1000)
    (media / "bad.jpg").symlink_to(secret)
    (media / "good.jpg").symlink_to(media / "in" / "ok.jpg")
    (media / "round.jpg").symlink_to(media / "round.jpg")
    (media / "loop").symlink_to(media)
    [good] = frame.list()["pictures"]
    assert good["name"] == "good" and frame.picture(good["id"])
    # One that became a link out after the list was given.
    [ok] = frame.list(f"{ROOT}/in")["pictures"]
    (media / "in" / "ok.jpg").unlink()
    (media / "in" / "ok.jpg").symlink_to(secret)
    assert frame.refusal(frame.picture, ok["id"]) == frame.refusal(frame.picture, good["id"]) == "no_picture"
    # And a folder on the way that did.
    _photo(media / "trip" / "s.jpg")
    [trip] = frame.list(f"{ROOT}/trip")["pictures"]
    (media / "trip" / "s.jpg").unlink()
    (media / "trip").rmdir()
    _photo(media.parent / "other" / "s.jpg")
    (media / "trip").symlink_to(media.parent / "other")
    assert frame.refusal(frame.picture, trip["id"]) == "no_picture"


def test_what_is_no_file_never_holds_a_thread(frame, fp, media) -> None:
    os.mkfifo(media / "pipe.jpg")
    (media / "folder.jpg").mkdir()
    assert frame.list()["pictures"] == []
    started = time.monotonic()
    assert fp.read_picture(str(media), "pipe.jpg", 400, UTC) is None and time.monotonic() - started < 2


def _exif(turn=1, taken: str | None = None, offset: str | None = None) -> Image.Exif:
    exif = Image.Exif()
    exif[0x0112] = turn
    exif[0x010F] = "SecretCamera"
    exif.get_ifd(0x8825)[2] = (51.0, 30.0, 26.0)
    more = exif.get_ifd(0x8769)
    if taken is not None:
        more[36867] = taken
    if offset is not None:
        more[36881] = offset
    return exif


def _halves(turn: int) -> Image.Image:
    """Red on top and blue below once it is the right way up."""
    upright = Image.new("RGB", (300, 400), (220, 20, 20))
    upright.paste((20, 20, 220), (0, 200, 300, 400))
    upright.paste((20, 200, 20), (0, 0, 60, 60))
    back = {
        1: None, 2: Image.Transpose.FLIP_LEFT_RIGHT, 3: Image.Transpose.ROTATE_180, 4: Image.Transpose.FLIP_TOP_BOTTOM,
        5: Image.Transpose.TRANSPOSE, 6: Image.Transpose.ROTATE_90, 7: Image.Transpose.TRANSVERSE, 8: Image.Transpose.ROTATE_270,
    }[turn]
    return upright if back is None else upright.transpose(back)


@pytest.mark.parametrize("turn", range(1, 9))
def test_a_picture_is_the_right_way_up(frame, media, turn) -> None:
    _halves(turn).save(media / "a.jpg", exif=_exif(turn), quality=95)
    drawn, _ = frame.picture(frame.list()["pictures"][0]["id"], width=150)
    assert drawn.size == (150, 200)
    corner, top, low = (drawn.getpixel(at) for at in ((12, 12), (120, 50), (75, 170)))
    assert corner[1] > 150 and top[0] > 170 and top[2] < 80 and low[2] > 170 and low[0] < 80


def test_nothing_of_the_file_goes_along(frame, media) -> None:
    _halves(1).save(
        media / "a.jpg", exif=_exif(1, "2024:07:04 18:30:00"), comment=b"SecretComment",
        icc_profile=ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes(),
    )
    words = PngImagePlugin.PngInfo()
    words.add_text("Place", "SecretPlace")
    Image.new("RGBA", (50, 50), (0, 0, 0, 0)).save(media / "b.png", pnginfo=words, exif=_exif())
    for one in frame.list()["pictures"]:
        drawn, reply = frame.picture(one["id"])
        data = base64.b64decode(reply["jpeg"])
        assert b"Secret" not in data and b"Exif" not in data and b"ICC_PROFILE" not in data
        assert not drawn.getexif() and set(drawn.info) <= {"jfif", "jfif_version", "jfif_unit", "jfif_density"} and drawn.mode == "RGB"
        # What is clear is white, and nothing is made larger.
        if one["name"] == "b":
            assert drawn.size == (50, 50) and min(drawn.getpixel((25, 25))) > 250


@pytest.mark.parametrize(("taken", "offset", "at"), [
    ("2024:07:04 18:30:00", None, datetime(2024, 7, 4, 18, 30, tzinfo=HOME)),
    ("2024:07:04 18:30:00", "+02:00", datetime(2024, 7, 4, 16, 30, tzinfo=UTC)),
    ("2024:07:04 18:30:00", "odd", datetime(2024, 7, 4, 18, 30, tzinfo=HOME)),
    ("0000:00:00 00:00:00", None, None), ("yesterday", None, None), (None, None, None),
])
def test_when_it_was_taken(frame, media, taken, offset, at) -> None:
    _halves(1).save(media / "a.jpg", exif=_exif(1, taken, offset))
    _, reply = frame.picture(frame.list()["pictures"][0]["id"])
    assert reply.get("at") == (None if at is None else int(at.timestamp()))


def test_every_kind_of_picture_and_the_width(frame, media) -> None:
    _photo(media / "cmyk.jpg", size=(40, 30))
    Image.new("CMYK", (1300, 900), (0, 200, 200, 0)).save(media / "cmyk.jpg")
    Image.new("L", (1300, 900), 90).save(media / "gray.jpg")
    Image.new("P", (900, 900)).save(media / "few.gif", transparency=0)
    Image.new("I;16", (500, 500)).save(media / "deep.png")
    Image.new("RGBA", (900, 900), (0, 0, 0, 90)).save(media / "clear.webp")
    Image.new("RGB", (300, 6000)).save(media / "strip.png")
    sizes = {one["name"]: frame.picture(one["id"], width=420)[0].size for one in frame.list()["pictures"]}
    assert sizes == {
        "cmyk": (420, 291), "gray": (420, 291), "few": (420, 420), "deep": (420, 420), "clear": (420, 420), "strip": (32, 630),
    }
    any_id = frame.list()["pictures"][0]["id"]
    # A watch gets no more than its own, whatever it asks for.
    assert max(frame.picture(any_id, width=5000, most=420)[0].size) <= 630
    for odd in (None, 0, 39, -5, True, "400", float("nan"), float("inf"), 10**400):
        assert frame.refusal(frame.picture, any_id, width=odd) == "invalid"


def test_what_is_too_large_or_broken_is_not_decoded(frame, fp, media, monkeypatch) -> None:
    _photo(media / "a.jpg")
    _photo(media / "b.png")
    (media / "c.jpg").write_bytes((media / "a.jpg").read_bytes()[:700])
    (media / "d.jpg").write_text("no picture at all")
    # Another format under a name that is fine.
    Image.new("RGB", (20, 20)).save(media / "e.jpg", format="TIFF")
    ids = {one["name"]: one["id"] for one in frame.list()["pictures"]}
    assert len(ids) == 5
    for name in "cde":
        assert frame.refusal(frame.picture, ids[name]) == "no_picture"
    monkeypatch.setattr(fp, "MAX_PIXELS", 1000)
    assert frame.refusal(frame.picture, ids["b"]) == "no_picture" and frame.picture(ids["a"])
    monkeypatch.setattr(fp, "MAX_JPEG_PIXELS", 1000)
    assert frame.refusal(frame.picture, ids["a"]) == "no_picture"
    monkeypatch.setattr(fp, "MAX_BYTES", 100)
    assert frame.refusal(frame.picture, ids["a"]) == "no_picture"
    assert [one["name"] for one in frame.list()["pictures"]] == ["d"]


def test_the_list_and_the_ids_that_are_kept_have_an_end(frame, fp, media, monkeypatch) -> None:
    for at in range(12):
        _photo(media / f"{at:02}.png", size=(4, 4), at=1000 + at)
    monkeypatch.setattr(fp, "MAX_PICTURES", 5)
    monkeypatch.setattr(fp, "MAX_IDS", 7)
    listed = frame.list()["pictures"]
    assert [one["name"] for one in listed] == ["11", "10", "09", "08", "07"]
    for at in (11, 10, 9):
        (media / f"{at:02}.png").unlink()
    newer = frame.list()["pictures"]
    assert len(frame.held._given["ann"]) == 7 and all(frame.picture(one["id"]) for one in newer)
    monkeypatch.setattr(fp, "MAX_USERS", 1)
    frame.list(by="bob")
    assert list(frame.held._given) == ["bob"]


def test_little_runs_at_once_and_a_crowd_is_sent_away(frame, fp, media, monkeypatch) -> None:
    _photo(media / "a.jpg")
    picture_id = frame.list()["pictures"][0]["id"]
    running, most, lock = 0, 0, threading.Lock()

    def slow(*_args):
        nonlocal running, most
        with lock:
            running += 1
            most = max(most, running)
        time.sleep(0.03)
        with lock:
            running -= 1
        return b"x", None

    monkeypatch.setattr(fp, "read_picture", slow)

    async def crowd():
        held = fp.FramePictures(frame.hass)
        held._given = frame.held._given
        asks = [asyncio.create_task(held.async_picture(picture_id, 400, "ann")) for _ in range(40)]
        await asyncio.sleep(0.01)
        # One that is given up does not make room while its thread runs.
        asks[0].cancel()
        replies = await asyncio.gather(*asks, return_exceptions=True)
        # Then there is room again.
        assert (await held.async_picture(picture_id, 400, "ann"))["jpeg"] and held._waiting == 0
        return replies

    replies = asyncio.run(crowd())
    codes = [one.code for one in replies if isinstance(one, fp.FrameError)]
    assert most == fp.AT_ONCE and codes == ["too_many"] * (40 - fp.MAX_WAITING)


def test_no_name_of_a_file_is_written_to_the_log(frame, media, caplog) -> None:
    caplog.set_level(logging.DEBUG, logger=_PKG)
    (media / "Emma.jpg").write_text("no picture")
    assert frame.refusal(frame.picture, frame.list()["pictures"][0]["id"]) == "no_picture"
    assert caplog.text and "Emma" not in caplog.text


def test_the_ops_are_there() -> None:
    views, setup = ((_DIR / name).read_text() for name in ("wa_v2_views.py", "__init__.py"))
    for op in ("frame_folders", "frame_list", "frame_picture"):
        assert f'"{op}": _op_{op},' in views
    assert "register_capability(FRAME_PICTURES_CAPABILITY)" in setup
