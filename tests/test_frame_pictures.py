"""The pictures of Home Assistant's media folders (``frame_pictures.py``):
what is listed and in which order, what is refused, and that nothing outside
the media folders is ever read."""

from __future__ import annotations

import ast
import asyncio
import base64
import io
import os
from pathlib import Path
import threading
import types
from typing import Any

from PIL import Image, ImageCms
import pytest
import test_home_map_page_add as base

_VIEWS = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "wa_v2_views.py"
PHOTOS = "media-source://media_source/local/Photos"


@pytest.fixture(scope="module")
def frame():
    with base._loaded():
        yield base._load("frame_pictures")


@pytest.fixture
def media(tmp_path) -> Path:
    (tmp_path / "media").mkdir()
    return tmp_path / "media"


def _picture(path: Path, size: tuple[int, int] = (40, 30), at: int = 1000, color: Any = "red", **save: Any) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.new("RGBA" if isinstance(color, tuple) and len(color) == 4 else "RGB", size, color).save(path, **save)
    os.utime(path, (at, at))
    return path


def _home(frame, media: Path, **users: bool) -> Any:
    async def in_thread(job, *args):
        return await asyncio.to_thread(job, *args)

    async def may_see(user_id):
        return user_id is None or users.get(user_id, False)

    clock = types.SimpleNamespace(now=0.0)
    home = frame.FramePictures(lambda: {"local": str(media)}, in_thread, may_see, lambda: clock.now)
    home.clock = clock
    return home


def _refused(frame, run) -> str:
    with pytest.raises(frame.FrameError) as err:
        asyncio.run(run)
    return err.value.code


def _opened(reply: dict[str, Any]) -> Image.Image:
    return Image.open(io.BytesIO(base64.b64decode(reply["jpeg"])))


# ── the folders ──────────────────────────────────────────────────────────


def test_every_folder_with_pictures_and_how_many(frame, media) -> None:
    for name in ("Photos/a.jpg", "Photos/2024/b.JPG", "Photos/2024/c.png", "Photos/2024/Snow/d.webp", "other/e.gif"):
        _picture(media / name)
    (media / "Music").mkdir()
    (media / "Music" / "song.mp3").write_text("x")
    _picture(media / "Photos/@eaDir/a.jpg")
    _picture(media / ".hidden/a.jpg")
    got = asyncio.run(_home(frame, media).async_folders(None))["folders"]
    assert [(one["id"].removeprefix(frame.PREFIX), one["name"], one["count"]) for one in got] == [
        ("local", "Media", 5),
        ("local/other", "other", 1),
        ("local/Photos", "Photos", 4),
        ("local/Photos/2024", "Photos / 2024", 3),
        ("local/Photos/2024/Snow", "Photos / 2024 / Snow", 1),
    ]


def test_many_folders_keep_every_year_and_the_next_media_folder(frame, media, tmp_path) -> None:
    for year in range(2017, 2027):
        for day in range(1, 31):
            _picture(media / f"{year}/{year}-01-{day:02}/a.jpg", (4, 4))
    _picture(tmp_path / "nas" / "Trip" / "a.jpg")
    got = [one["id"].removeprefix(frame.PREFIX) for one in frame.find_folders({"local": str(media), "nas": str(tmp_path / "nas")})]
    assert len(got) == frame.MAX_FOLDERS
    assert {f"local/{year}" for year in range(2017, 2027)} | {"local", "nas", "nas/Trip"} <= set(got)
    # Each one still stands under the folder it is in.
    assert got.index("local/2017") < got.index("local/2017/2017-01-01") < got.index("local/2018") < got.index("nas")


def test_look_again_looks_again(frame, media) -> None:
    home = _home(frame, media)
    assert asyncio.run(home.async_folders(None))["folders"] == []
    _picture(media / "Photos/a.jpg")
    assert asyncio.run(home.async_folders(None))["folders"] == []
    assert len(asyncio.run(home.async_folders(None, anew=True))["folders"]) == 2
    assert len(asyncio.run(home.async_folders(None))["folders"]) == 2


def test_no_media_folder_and_an_empty_one(frame, media, tmp_path) -> None:
    assert asyncio.run(_home(frame, media).async_folders(None)) == {"folders": []}
    assert asyncio.run(_home(frame, tmp_path / "gone").async_folders(None)) == {"folders": []}


# ── the list ─────────────────────────────────────────────────────────────


def test_the_newest_first_with_the_folders_in_it(frame, media) -> None:
    for name, at in (("old.jpg", 1000), ("sub/new.jpg", 3000), ("middle.png", 2000), ("notes.txt.jpg.txt", 4000)):
        if name.endswith("txt"):
            (media / "Photos" / name).write_text("no")
        else:
            _picture(media / "Photos" / name, at=at)
    home = _home(frame, media)
    got = asyncio.run(home.async_list(PHOTOS, None))
    names = [os.path.basename(home._given[None][PHOTOS][one["id"]].path) for one in got["pictures"]]
    assert names == ["new.jpg", "middle.png", "old.jpg"]
    again = asyncio.run(_home(frame, media).async_list(PHOTOS, None))
    # The same after a restart of Home Assistant.
    assert again == got
    _picture(media / "Photos" / "middle.png", at=5000)
    home.clock.now = frame.FRESH_FOR + 1
    changed = asyncio.run(home.async_list(PHOTOS, None))
    assert changed["rev"] != got["rev"] and len({one["id"] for one in changed["pictures"] + got["pictures"]}) == 4


def test_at_most_500(frame, media) -> None:
    _picture(media / "Photos/one.jpg")
    for n in range(620):
        os.link(media / "Photos/one.jpg", media / f"Photos/{n}.jpg")
    got = asyncio.run(_home(frame, media).async_list(PHOTOS, None))
    assert len(got["pictures"]) == frame.MAX_PICTURES


def test_a_look_that_ends_early_has_the_newest_years(frame, media, monkeypatch) -> None:
    for year in range(2017, 2027):
        for n in range(10):
            _picture(media / f"Photos/{year}/{n}.jpg", (4, 4), at=year * 1000 + n)
    monkeypatch.setattr(frame, "MAX_ENTRIES", 45)
    home = _home(frame, media)
    got = asyncio.run(home.async_list(PHOTOS, None))["pictures"]
    first = home._given[None][PHOTOS][got[0]["id"]]
    assert first.path.endswith("/2026/9.jpg") and len(got) < 100


def test_an_empty_folder_has_no_pictures_and_a_missing_one_is_not_found(frame, media) -> None:
    (media / "Photos").mkdir()
    home = _home(frame, media)
    assert asyncio.run(home.async_list(PHOTOS, None))["pictures"] == []
    assert _refused(frame, home.async_list(PHOTOS + "2", None)) == "not_found"


@pytest.mark.parametrize(
    "source",
    [
        None, 7, "", "Photos", "/etc", "media-source://media_source", "media-source://media_source/",
        "media-source://media_source/other/Photos", "media-source://radio_browser/local", "media-source://media_source//etc",
        PHOTOS + "/..", PHOTOS + "/../../secret", PHOTOS + "/./x", PHOTOS + "//x", PHOTOS + "/\x00", PHOTOS + "/a\\..\\b",
        "media-source://media_source/local/../secret", "media-source://media_source/local/.hidden",
        "media-source://media_source/local" + "/a" * 20, "media-source://media_source/local/" + "a" * 3000,
    ],
)
def test_only_ways_down_from_a_media_folder(frame, media, source) -> None:
    _picture(media / "Photos/a.jpg")
    _picture(media.parent / "secret/b.jpg")
    _picture(media / ".hidden/c.jpg")
    assert _refused(frame, _home(frame, media).async_list(source, None)) == "not_found"


def test_links_that_lead_out(frame, media) -> None:
    secret = _picture(media.parent / "secret/b.jpg")
    _picture(media / "Photos/a.jpg")
    _picture(media / "More/c.jpg")
    (media / "Photos/out.jpg").symlink_to(secret)
    (media / "Photos/out").symlink_to(secret.parent)
    (media / "Photos/round").symlink_to(media)
    (media / "Photos/inside.jpg").symlink_to(media / "More/c.jpg")
    (media / "Photos/broken.jpg").symlink_to(media / "none.jpg")
    (media / "Linked").symlink_to(secret.parent)
    # Beside it, with a name that begins the same.
    _picture(media.parent / "media2/d.jpg")
    (media / "Near").symlink_to(media.parent / "media2")
    home = _home(frame, media)
    asyncio.run(home.async_list(PHOTOS, None))
    assert sorted(os.path.basename(one.path) for one in home._given[None][PHOTOS].values()) == ["a.jpg", "c.jpg"]
    for name in ("Linked", "Near", "Photos/out"):
        assert _refused(frame, home.async_list(f"{frame.PREFIX}local/{name}", None)) == "not_found"
    assert not any("out" in one["name"] or one["name"] in ("Linked", "Near") for one in asyncio.run(home.async_folders(None))["folders"])


def test_a_media_folder_that_is_a_link_itself(frame, media, tmp_path) -> None:
    _picture(media / "Photos/a.jpg")
    (tmp_path / "way").symlink_to(media)
    home = _home(frame, tmp_path / "way")
    got = asyncio.run(home.async_list(PHOTOS, None))["pictures"]
    assert _opened(asyncio.run(home.async_picture(got[0]["id"], None, None, "PAD"))).size == (40, 30)


# ── a picture ────────────────────────────────────────────────────────────


def _one(frame, media, width: Any = None) -> dict[str, Any]:
    home = _home(frame, media)
    got = asyncio.run(home.async_list(PHOTOS, None))["pictures"]
    return asyncio.run(home.async_picture(got[0]["id"], width, None, "PAD"))


@pytest.mark.parametrize(
    ("size", "width", "want"),
    [
        ((4000, 3000), None, (2400, 1800)), ((3000, 4000), 2400, (1800, 2400)), ((4000, 3000), 9999, (2400, 1800)),
        ((4000, 3000), 1, (200, 150)), ((300, 200), 2400, (300, 200)), ((4000, 3000), "x", (2400, 1800)),
        ((4000, 3000), True, (2400, 1800)), ((4000, 3000), float("nan"), (2400, 1800)), ((6000, 400), 1200, (1200, 80)),
    ],
)
def test_the_size(frame, media, size, width, want) -> None:
    _picture(media / "Photos/a.jpg", size)
    assert _opened(_one(frame, media, width)).size == want


@pytest.mark.parametrize("name", ["a.jpg", "a.png", "a.webp", "a.gif"])
def test_every_kind(frame, media, name) -> None:
    _picture(media / "Photos" / name, color=(200, 30, 30))
    got = _opened(_one(frame, media))
    red, green, blue = got.getpixel((20, 15))
    assert (got.format, got.mode) == ("JPEG", "RGB") and red > 180 and green < 60 and blue < 60


def test_what_is_clear_is_black(frame, media) -> None:
    _picture(media / "Photos/a.png", color=(255, 255, 255, 0))
    assert max(_opened(_one(frame, media)).getpixel((5, 5))) < 8


def test_turned_the_right_way_up_and_nothing_else_left_in_it(frame, media) -> None:
    exif = Image.Exif()
    exif[0x0112] = 6
    exif[0x010F] = "Some Camera"
    exif[0x0132] = "2026:01:02 03:04:05"
    exif.get_ifd(0x8769)[0x9003] = "2026:07:04 18:30:00"
    exif.get_ifd(0x8825)[1] = "N"
    image = Image.new("RGB", (40, 20), "blue")
    image.paste("red", (0, 0, 20, 20))
    (media / "Photos").mkdir()
    image.save(media / "Photos/a.jpg", exif=exif, quality=95, comment=b"at home")
    reply = _one(frame, media)
    got = _opened(reply)
    assert got.size == (20, 40) and got.getpixel((10, 5))[0] > 200 and got.getpixel((10, 35))[2] > 200
    assert reply["at"] == "2026-07-04T18:30:00"
    raw = base64.b64decode(reply["jpeg"])
    assert not got.getexif() and b"Exif" not in raw and b"at home" not in raw and b"Some Camera" not in raw


@pytest.mark.parametrize("said", ["0000:00:00 00:00:00", "soon", ""])
def test_a_camera_without_a_clock(frame, media, said) -> None:
    exif = Image.Exif()
    exif[0x0132] = said
    _picture(media / "Photos/a.jpg", exif=exif)
    assert "at" not in _one(frame, media)


def test_all_the_ways_a_camera_is_held(frame) -> None:
    from PIL import ImageOps

    image = Image.new("RGB", (48, 32), "white")
    image.paste("red", (0, 0, 24, 16))
    image.paste("blue", (24, 16, 48, 32))
    for turned in range(1, 9):
        exif = Image.Exif()
        exif[0x0112] = turned
        out = io.BytesIO()
        image.save(out, "PNG", exif=exif)
        want = ImageOps.exif_transpose(Image.open(io.BytesIO(out.getvalue()))).convert("RGB")
        got = Image.open(io.BytesIO(frame.draw(out.getvalue(), 2400)[0]))
        assert got.size == want.size, turned
        for at in ((4, 4), (want.width - 5, 4), (4, want.height - 5)):
            assert all(abs(a - b) < 40 for a, b in zip(got.getpixel(at), want.getpixel(at), strict=True)), turned


def test_a_picture_with_colors_of_its_own(frame, media) -> None:
    profile = ImageCms.ImageCmsProfile(ImageCms.createProfile("LAB")).tobytes()
    _picture(media / "Photos/a.jpg", icc_profile=profile)
    got = _opened(_one(frame, media))
    assert "icc_profile" not in got.info and got.size == (40, 30)


@pytest.mark.parametrize("data", [b"", b"not a picture", b"\xff\xd8\xff\xe0" + b"x" * 400, b"<svg/>"])
def test_a_broken_file(frame, media, data) -> None:
    (media / "Photos").mkdir()
    (media / "Photos/a.jpg").write_bytes(data)
    home = _home(frame, media)
    got = asyncio.run(home.async_list(PHOTOS, None))["pictures"]
    assert _refused(frame, home.async_picture(got[0]["id"], None, None, "PAD")) == "no_picture"


def test_a_half_written_file(frame, media) -> None:
    path = _picture(media / "Photos/a.jpg", (800, 600))
    path.write_bytes(path.read_bytes()[:900])
    home = _home(frame, media)
    got = asyncio.run(home.async_list(PHOTOS, None))["pictures"]
    assert _refused(frame, home.async_picture(got[0]["id"], None, None, "PAD")) == "no_picture"


def test_huge_ones(frame, media, monkeypatch) -> None:
    _picture(media / "Photos/a.png", (400, 400))
    home = _home(frame, media)
    one = asyncio.run(home.async_list(PHOTOS, None))["pictures"][0]["id"]
    monkeypatch.setattr(frame, "MAX_OTHER_PIXELS", 400 * 399)
    assert _refused(frame, home.async_picture(one, None, None, "PAD")) == "no_picture"
    monkeypatch.undo()
    monkeypatch.setattr(frame, "MAX_BYTES", 50)
    assert _refused(frame, home.async_picture(one, None, None, "PAD")) == "no_picture"


def test_one_that_comes_in_passes_has_a_limit_of_its_own(frame, media, monkeypatch) -> None:
    _picture(media / "Photos/a.jpg", (400, 400), at=2000, progressive=True)
    _picture(media / "Photos/b.jpg", (400, 400), at=1000)
    home = _home(frame, media)
    passes, plain = (one["id"] for one in asyncio.run(home.async_list(PHOTOS, None))["pictures"])
    monkeypatch.setattr(frame, "MAX_PROGRESSIVE_PIXELS", 400 * 399)
    assert _refused(frame, home.async_picture(passes, None, None, "PAD")) == "no_picture"
    assert "jpeg" in asyncio.run(home.async_picture(plain, None, None, "PAD"))


def test_a_file_that_became_a_link_or_went(frame, media) -> None:
    secret = _picture(media.parent / "secret/b.jpg")
    path = _picture(media / "Photos/a.jpg")
    home = _home(frame, media)
    one = asyncio.run(home.async_list(PHOTOS, None))["pictures"][0]["id"]
    path.unlink()
    assert _refused(frame, home.async_picture(one, None, None, "PAD")) == "not_found"
    path.symlink_to(secret)
    assert _refused(frame, home.async_picture(one, None, None, "PAD")) == "not_found"
    path.unlink()
    os.mkfifo(path)
    assert _refused(frame, home.async_picture(one, None, None, "PAD")) == "not_found"


# ── who may ──────────────────────────────────────────────────────────────


@pytest.mark.skipif(os.geteuid() == 0, reason="root may open everything")
def test_a_file_home_assistant_may_not_open(frame, media) -> None:
    path = _picture(media / "Photos/a.jpg")
    home = _home(frame, media)
    one = asyncio.run(home.async_list(PHOTOS, None))["pictures"][0]["id"]
    path.chmod(0)
    assert _refused(frame, home.async_picture(one, None, None, "PAD")) == "no_picture"


def test_an_id_is_good_only_for_who_was_given_it(frame, media) -> None:
    _picture(media / "Photos/a.jpg")
    home = _home(frame, media, alex=True, sam=True, gone=False)
    one = asyncio.run(home.async_list(PHOTOS, "alex"))["pictures"][0]["id"]
    assert "jpeg" in asyncio.run(home.async_picture(one, 400, "alex", "PAD"))
    assert _refused(frame, home.async_picture(one, 400, "sam", "PAD2")) == "not_found"
    assert _refused(frame, home.async_picture(one, 400, None, "PAD3")) == "not_found"
    for bad in (None, 7, "", "../a.jpg", str(media / "Photos/a.jpg"), ["x"]):
        assert _refused(frame, home.async_picture(bad, 400, "alex", "PAD")) == "not_found"
    for run in (home.async_folders("gone"), home.async_list(PHOTOS, "gone"), home.async_picture(one, 400, "gone", "PAD")):
        assert _refused(frame, run) == "not_permitted"


def test_only_the_last_lists_are_remembered(frame, media) -> None:
    for n in range(frame.MAX_LISTS + 1):
        _picture(media / f"f{n}/a.jpg")
    home = _home(frame, media)
    ids = [asyncio.run(home.async_list(f"{frame.PREFIX}local/f{n}", None))["pictures"][0]["id"] for n in range(frame.MAX_LISTS + 1)]
    assert _refused(frame, home.async_picture(ids[0], 400, None, "PAD")) == "not_found"
    assert "jpeg" in asyncio.run(home.async_picture(ids[1], 400, None, "PAD"))


def test_one_after_the_other_for_a_device(frame, media, monkeypatch) -> None:
    _picture(media / "Photos/a.jpg")
    home = _home(frame, media)
    one = asyncio.run(home.async_list(PHOTOS, None))["pictures"][0]["id"]
    at_once, most, lock = 0, 0, threading.Lock()
    real = frame._read_and_draw

    def slow(found, side):
        nonlocal at_once, most
        with lock:
            at_once += 1
            most = max(most, at_once)
        threading.Event().wait(0.02)
        with lock:
            at_once -= 1
        return real(found, side)

    monkeypatch.setattr(frame, "_read_and_draw", slow)

    async def many():
        return await asyncio.gather(
            *(home.async_picture(one, 400, None, "PAD") for _ in range(frame.MAX_WAITING + 2)), return_exceptions=True
        )

    got = asyncio.run(many())
    assert most == 1
    assert [one.code for one in got if isinstance(one, frame.FrameError)] == ["too_many", "too_many"]
    # And it is free again after that.
    assert "jpeg" in asyncio.run(home.async_picture(one, 400, None, "PAD")) and not home._waiting and not home._turns


# ── the ops ──────────────────────────────────────────────────────────────


def _ops(frame, home) -> dict[str, Any]:
    names = {"_FRAME_STATUS", "_frame_op", "_op_frame_folders", "_op_frame_list", "_op_frame_picture"}
    tree = ast.parse(_VIEWS.read_text())
    nodes = [
        node for node in tree.body
        if getattr(node, "name", None) in names
        or (isinstance(node, ast.Assign) and getattr(node.targets[0], "id", None) in names)
    ]
    space: dict[str, Any] = {
        "__name__": f"{base._PKG}.wa_v2_views", "__package__": base._PKG, "_OpContext": object, "Response": object,
        "Any": Any, "NOT_PERMITTED_STATUS": 409,
    }
    exec(compile(ast.Module(nodes, []), str(_VIEWS), "exec"), space)  # noqa: S102
    return space


def test_the_signed_ops(frame, media, monkeypatch) -> None:
    _picture(media / "Photos/a.jpg")
    home = _home(frame, media, alex=True)
    monkeypatch.setattr(frame, "frame_pictures", lambda _hass: home)
    ops = _ops(frame, home)

    compressed: list[bool] = []

    def signed(body, status=200, compress=True):
        compressed.append(compress)
        return body, status

    def ask(op: str, user: str = "alex", **payload: Any) -> tuple[dict[str, Any], int]:
        ctx = types.SimpleNamespace(
            hass=None, user_id=user, watch_id="PAD", payload=payload, signed_json=signed
        )
        return asyncio.run(ops[f"_op_{op}"](ctx))

    assert ask("frame_folders")[0]["folders"][1] == {"id": PHOTOS, "name": "Photos", "count": 1}
    body, status = ask("frame_list", source=PHOTOS)
    assert (status, body["ok"], len(body["pictures"])) == (200, True, 1)
    body, status = ask("frame_picture", id=body["pictures"][0]["id"], width=1200)
    assert status == 200 and body["ok"] and set(body) == {"ok", "jpeg"}
    assert compressed == [True, True, False]
    body, status = ask("frame_picture", id="x")
    assert (status, body["ok"], body["error"]) == (409, False, "not_found")
    assert ask("frame_folders", user="sam")[0]["error"] == "not_permitted"


def test_the_home_s_own_hands(frame, media) -> None:
    _picture(media / "Photos/a.jpg")

    async def job(work, *args):
        return work(*args)

    async def get_user(user_id):
        return {"alex": types.SimpleNamespace(is_active=True), "old": types.SimpleNamespace(is_active=False)}.get(user_id)

    hass = types.SimpleNamespace(
        data={}, async_add_executor_job=job, config=types.SimpleNamespace(media_dirs={"local": str(media)}),
        auth=types.SimpleNamespace(async_get_user=get_user),
    )
    home = frame.frame_pictures(hass)
    assert frame.frame_pictures(hass) is home
    assert asyncio.run(home.async_folders("alex"))["folders"] and asyncio.run(home.async_folders(None))["folders"]
    for user in ("old", "nobody"):
        assert _refused(frame, home.async_folders(user)) == "not_permitted"
